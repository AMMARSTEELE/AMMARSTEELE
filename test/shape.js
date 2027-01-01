// Does a window region let clicks through and still draw, on a transparent window? Prints SHAPE lines.
const { app, BrowserWindow } = require('electron'), { execFileSync } = require('node:child_process');
app.whenReady().then(async () => {
  const w = new BrowserWindow({ x: 0, y: 0, width: 900, height: 700, frame: false, transparent: true, alwaysOnTop: true, skipTaskbar: true, focusable: false, resizable: false, show: false });
  await w.loadURL('data:text/html,<body style="margin:0;background:transparent"><div style="position:absolute;left:300px;top:300px;width:200px;height:200px;background:red"></div><div style="position:absolute;left:600px;top:300px;width:100px;height:100px;background:lime"></div>');
  w.setShape([{ x: 300, y: 300, width: 200, height: 200 }]); w.showInactive(); await new Promise(r => setTimeout(r, 2000));
  const id = Number(w.getNativeWindowHandle().readBigInt64LE());
  const probe = n => console.log('SHAPE', n, execFileSync('powershell', ['-NoProfile', '-Command', `Add-Type -A System.Drawing;Add-Type 'using System;using System.Runtime.InteropServices;public struct P{public int x,y;}public class U{[DllImport("user32.dll")]public static extern IntPtr WindowFromPoint(P p);[DllImport("user32.dll")]public static extern IntPtr GetAncestor(IntPtr h,uint f);}';$b=New-Object Drawing.Bitmap 1,1;$g=[Drawing.Graphics]::FromImage($b);foreach($q in @(400,400),@(650,350),@(100,600)){$p=New-Object P;$p.x=$q[0];$p.y=$q[1];$h=[U]::GetAncestor([U]::WindowFromPoint($p),2);$g.CopyFromScreen($q[0],$q[1],0,0,$b.Size);"$($q -join ',') ours=$($h -eq ${id}) color=$($b.GetPixel(0,0).Name)"}`]).toString().trim().split(/\r?\n/).join(' | '));
  probe('box only'); w.setShape([{ x: 300, y: 300, width: 200, height: 200 }, { x: 600, y: 300, width: 100, height: 100 }]); await new Promise(r => setTimeout(r, 500)); probe('both'); app.exit();
});
