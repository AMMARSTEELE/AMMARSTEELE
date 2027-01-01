// Compiles native/Helper.cs with the C# compiler built into Windows (or Mono's, elsewhere).
const { execFileSync } = require('node:child_process'), fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '..'), out = path.join(root, 'build/bin/MeniscusHelper.exe');
const win = process.platform === 'win32';
const csc = win ? path.join(process.env.WINDIR, 'Microsoft.NET/Framework64/v4.0.30319/csc.exe') : 'mcs';
fs.mkdirSync(path.dirname(out), { recursive: true });
const refs = ['System.Drawing', 'System.Management', 'System.Web.Extensions', 'Microsoft.CSharp', 'System.Core'].map(r => `-r:${r}.dll`);
execFileSync(csc, ['-nologo', '-target:winexe', '-platform:x64', '-optimize+', ...refs, `-out:${out}`, path.join(root, 'native/Helper.cs')], { stdio: 'inherit' });
console.log('built', out);
