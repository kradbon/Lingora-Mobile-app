// Compile the app's TypeScript modules in memory for the Node test runner.
const ts = require('typescript');
const fs = require('node:fs');
require.extensions['.ts'] = (module, filename) => {
  const {outputText} = ts.transpileModule(fs.readFileSync(filename,'utf8'), {
    compilerOptions: {module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022, esModuleInterop:true}
  });
  module._compile(outputText,filename);
};
