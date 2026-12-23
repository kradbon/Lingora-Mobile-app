// Only the native adapter persists real bearer credentials across launches.
export interface Vault {
  get(key: string): Promise<string | null>;
  put(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
}
const tokenKey = 'lingora_auth_token';
const usersKey = 'lingora_offline_users';
export function academyOwner(id:number|undefined,offline:boolean,server:string){
  const root='lingora.php.v1.';
  if(id===undefined)return root+'guest';
  if(!Number.isSafeInteger(id)||id<=0)throw Error('Invalid user');
  return root+(offline?'legacy.':'account.'+encodeURIComponent(server.replace(/\/+$/,''))+'.')+id;
}
export function createSessionStore(local: Vault, secure: Vault, server:string) {
  const scope=server.replace(/\/+$/,'');
  // Unscoped tokens predate server binding. Preserve them securely, but require fresh login.
  const scopedKey='lingora_session_v2';
  async function verifiedWrite(key: string, value: string) {
    await secure.put(key, value);
    if (await secure.get(key) !== value) throw new Error('Credential storage unavailable');
  }
  async function migrate() {
    const old = await local.get(tokenKey);
    if (old !== null) {
      if (old && !old.startsWith('offline:') && !(await secure.get(tokenKey))) {
        await verifiedWrite(tokenKey, old);
      }
      await local.remove(tokenKey);
    }
    const raw = await local.get(usersKey);
    if (raw === null) return;
    const users = JSON.parse(raw);
    if (!Array.isArray(users)) throw new Error('Invalid local profiles');
    const ids = new Set<number>();
    for (const user of users) {
      if (!Number.isSafeInteger(user?.id) || user.id<=0 || ids.has(user.id) || typeof user.email !== 'string')
        throw new Error('Invalid local profile');
      ids.add(user.id);
      if ('password' in user && typeof user.password !== 'string') throw new Error('Invalid credential');
    }
    let changed = false;
    for (const user of users) {
      if ('password' in user) {
        const key='legacy.'+user.id;
        const saved=await secure.get(key);
        if(saved===null)await verifiedWrite(key,user.password);
        else if(saved!==user.password)throw new Error('Conflicting local credential');
        delete user.password;
        changed = true;
      }
    }
    // Commit only after all writes verify. An interrupted migration can be retried.
    if (changed) await local.put(usersKey, JSON.stringify(users));
  }
  return {
    migrate,
    token: async () => {
      const raw=await secure.get(scopedKey);
      if(raw===null)return null;
      const session=JSON.parse(raw);
      if(typeof session?.token!=='string'||!session.token||typeof session.server!=='string')
        throw Error('Invalid session');
      return scope===session.server?session.token:null;
    },
    save: (token: string) => verifiedWrite(scopedKey, JSON.stringify({server:scope,token})),
    clear: () => secure.remove(scopedKey),
    legacyPassword: (id: number) => secure.get('legacy.' + id),
  };
}
