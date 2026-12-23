import { client } from './client';
import { OFFLINE_MODE } from '../config';
import { getOfflineUserFromSession, loginOffline, setOfflineSessionEmail } from '../offline';

export type Account = { id: number; name: string; email: string };
type Session = { token: string | null; user: Account };

export async function loginMobile(body: {email:string; password:string}): Promise<Session> {
  if (!OFFLINE_MODE) return (await client.post<Session>('/auth/login-mobile', body)).data;
  const user = await loginOffline(body.email, body.password);
  await setOfflineSessionEmail(user.email);
  return { user, token: null };
}
export async function register(body: {name:string; email:string; password:string}): Promise<Session> {
  if (OFFLINE_MODE) throw new Error('Guest learning only');
  return (await client.post<Session>('/auth/register', body)).data;
}
export async function me(): Promise<Account> {
  if (OFFLINE_MODE) return getOfflineUserFromSession();
  return (await client.get<Account>('/auth/me')).data;
}
export const ping = async () => (await client.get('/ping')).data;
