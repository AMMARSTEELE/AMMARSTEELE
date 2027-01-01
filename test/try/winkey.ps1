# Which way of catching the Windows key works, and does it leave Win+R alone? Prints TRY lines.
Add-Type -ReferencedAssemblies System.Windows.Forms @'
using System;using System.Text;using System.Threading;using System.Diagnostics;using System.Runtime.InteropServices;
public class K{
 [StructLayout(LayoutKind.Sequential)]public struct MSG{public IntPtr h;public uint m;public IntPtr w,l;public uint t;public int x,y;}
 [StructLayout(LayoutKind.Sequential)]public struct KB{public uint vk,sc,fl,t;public IntPtr x;}
 public delegate IntPtr HP(int c,IntPtr w,IntPtr l);
 [DllImport("user32.dll",SetLastError=true)]static extern bool RegisterHotKey(IntPtr h,int id,uint mod,uint vk);
 [DllImport("user32.dll")]static extern bool UnregisterHotKey(IntPtr h,int id);
 [DllImport("user32.dll")]static extern bool PeekMessage(out MSG m,IntPtr h,uint a,uint b,uint r);
 [DllImport("user32.dll")]static extern void keybd_event(byte vk,byte sc,uint f,IntPtr x);
 [DllImport("user32.dll")]static extern IntPtr GetForegroundWindow();
 [DllImport("user32.dll",CharSet=CharSet.Unicode)]static extern int GetWindowText(IntPtr h,StringBuilder s,int n);
 [DllImport("user32.dll")]static extern uint GetWindowThreadProcessId(IntPtr h,out uint p);
 [DllImport("user32.dll",SetLastError=true)]static extern IntPtr SetWindowsHookEx(int id,HP p,IntPtr mod,uint th);
 [DllImport("user32.dll")]static extern bool UnhookWindowsHookEx(IntPtr h);
 [DllImport("user32.dll")]static extern IntPtr CallNextHookEx(IntPtr h,int c,IntPtr w,IntPtr l);
 [DllImport("kernel32.dll",CharSet=CharSet.Unicode)]static extern IntPtr GetModuleHandle(string n);
 static int hot,alone,seen; static bool down,other; static HP keep;
 static void Pump(int ms){var w=Stopwatch.StartNew();MSG m;while(w.ElapsedMilliseconds<ms){while(PeekMessage(out m,IntPtr.Zero,0,0,1))if(m.m==0x312)hot++;Thread.Sleep(2);}}
 static void Key(byte k,bool up){keybd_event(k,0,up?2u:0u,IntPtr.Zero);Pump(60);}
 static string Front(){var h=GetForegroundWindow();var s=new StringBuilder(200);GetWindowText(h,s,200);uint p;GetWindowThreadProcessId(h,out p);try{return Process.GetProcessById((int)p).ProcessName+"/"+s;}catch{return "?";}}
 static void Say(string n){Pump(1500);Console.WriteLine("TRY "+n+": hotkey="+hot+" alone="+alone+" front="+Front());hot=alone=0;Key(0x1B,false);Key(0x1B,true);Pump(700);}
 static void Both(string n){Key(0x5B,false);Key(0x5B,true);Say(n+" Win");Key(0x5B,false);Key(0x52,false);Key(0x52,true);Key(0x5B,true);Say(n+" Win+R");}
 public static void Run(){
  Console.WriteLine("TRY start front="+Front());Both("nothing");
  bool ok=RegisterHotKey(IntPtr.Zero,1,8,0x5B);Console.WriteLine("TRY register="+ok+" error="+Marshal.GetLastWin32Error());if(ok){Both("hotkey");UnregisterHotKey(IntPtr.Zero,1);}
  ok=RegisterHotKey(IntPtr.Zero,2,8|0x4000,0x5B);Console.WriteLine("TRY register norepeat="+ok);if(ok){Both("hotkey2");UnregisterHotKey(IntPtr.Zero,2);}
  keep=(c,w,l)=>{if(c==0){var k=(KB)Marshal.PtrToStructure(l,typeof(KB));seen++;bool up=((int)w&1)==1;if(k.vk==0x5B||k.vk==0x5C){if(!up){if(!down){down=true;other=false;}}else{if(down&&!other){alone++;keybd_event(0xE8,0,0,IntPtr.Zero);keybd_event(0xE8,0,2,IntPtr.Zero);}down=false;}}else if(k.vk!=0xE8)other=true;}return CallNextHookEx(IntPtr.Zero,c,w,l);};
  var hk=SetWindowsHookEx(13,keep,GetModuleHandle(null),0);Console.WriteLine("TRY hook="+(hk!=IntPtr.Zero)+" error="+Marshal.GetLastWin32Error());Both("hook");UnhookWindowsHookEx(hk);Both("after");
 }}
'@
[K]::Run()
Get-ChildItem 'HKCU:\System\GameConfigStore\Children' -ErrorAction SilentlyContinue | Select-Object -First 3 | ForEach-Object { "TRY game $($_.GetValue('MatchedExeFullPath'))" }
"TRY done"
