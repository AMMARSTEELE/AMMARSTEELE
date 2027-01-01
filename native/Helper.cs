// Meniscus native helper. One JSON object per line on stdin and stdout.
// Written in C# 5 so the compiler that ships with every Windows PC can build it.
// If stdin closes (the app quit or crashed) the Windows taskbar is put back.
using System;
using System.Collections;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Linq;
using System.Management;
using System.Net.NetworkInformation;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Web.Script.Serialization;
using Microsoft.Win32;

static class W {
  public delegate bool EnumProc(IntPtr h, IntPtr l);
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L, T, R, B; }
  [StructLayout(LayoutKind.Sequential)] public struct SIZE { public int W, H; }
  [StructLayout(LayoutKind.Sequential)] public struct APPBARDATA { public int cbSize; public IntPtr hWnd; public uint msg; public uint edge; public RECT rc; public IntPtr lParam; }
  [StructLayout(LayoutKind.Sequential)] public struct BMIH { public int size, w, h; public short planes, bpp; public int comp, sizeImg, xp, yp, used, imp; }
  [StructLayout(LayoutKind.Sequential)] public struct BITMAP { public int type, w, h, wb; public short planes, bpp; public IntPtr bits; }
  [StructLayout(LayoutKind.Sequential, Pack = 4)] public struct PKEY { public Guid fmt; public int pid; }
  [StructLayout(LayoutKind.Sequential)] public struct PROPVARIANT { public ushort vt, r1, r2, r3; public IntPtr p; public IntPtr p2; }
  [DllImport("user32.dll")] public static extern bool SetProcessDpiAwarenessContext(IntPtr v);
  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc p, IntPtr l);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetClassName(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern IntPtr FindWindow(string c, string t);
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int c);
  [DllImport("user32.dll")] public static extern bool ShowWindowAsync(IntPtr h, int c);
  [DllImport("user32.dll")] public static extern IntPtr GetWindow(IntPtr h, uint c);
  [DllImport("user32.dll", EntryPoint = "GetWindowLongPtrW")] public static extern IntPtr GetWindowLongPtr(IntPtr h, int i);
  [DllImport("user32.dll", EntryPoint = "SetWindowLongPtrW")] public static extern IntPtr SetWindowLongPtr(IntPtr h, int i, IntPtr v);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern int GetSystemMetrics(int i);
  [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern IntPtr SendMessageTimeout(IntPtr h, uint m, IntPtr w, string l, uint f, uint t, out IntPtr r);
  [DllImport("user32.dll")] public static extern void keybd_event(byte vk, byte sc, uint f, IntPtr x);
  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h, IntPtr a, int x, int y, int w, int hh, uint f);
  [DllImport("user32.dll")] public static extern bool LockWorkStation();
  [DllImport("user32.dll", EntryPoint = "SystemParametersInfoW", CharSet = CharSet.Unicode)] public static extern bool SpiStr(uint a, uint u, StringBuilder s, uint f);
  [DllImport("user32.dll", EntryPoint = "SystemParametersInfoW")] public static extern bool SpiRect(uint a, uint u, ref RECT r, uint f);
  [DllImport("shell32.dll")] public static extern IntPtr SHAppBarMessage(uint m, ref APPBARDATA d);
  [DllImport("shell32.dll", CharSet = CharSet.Unicode, PreserveSig = false)] public static extern void SHCreateItemFromParsingName(string n, IntPtr b, ref Guid iid, [MarshalAs(UnmanagedType.Interface)] out IImageFactory f);
  [DllImport("shell32.dll")] public static extern int SHGetPropertyStoreForWindow(IntPtr h, ref Guid iid, [MarshalAs(UnmanagedType.Interface)] out IPropertyStore s);
  [DllImport("ole32.dll")] public static extern int PropVariantClear(ref PROPVARIANT v);
  [DllImport("dwmapi.dll")] public static extern int DwmGetWindowAttribute(IntPtr h, int a, out int v, int s);
  [DllImport("kernel32.dll")] public static extern IntPtr OpenProcess(uint a, bool i, uint pid);
  [DllImport("kernel32.dll")] public static extern bool CloseHandle(IntPtr h);
  [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] public static extern bool QueryFullProcessImageName(IntPtr h, int f, StringBuilder s, ref int n);
  [DllImport("gdi32.dll")] public static extern int GetObject(IntPtr h, int n, out BITMAP b);
  [DllImport("gdi32.dll")] public static extern int GetDIBits(IntPtr dc, IntPtr bmp, uint s, uint n, byte[] bits, ref BMIH i, uint u);
  [DllImport("gdi32.dll")] public static extern bool DeleteObject(IntPtr h);
  [DllImport("user32.dll")] public static extern IntPtr GetDC(IntPtr h);
  [DllImport("user32.dll")] public static extern int ReleaseDC(IntPtr h, IntPtr dc);
  public delegate void WinEvent(IntPtr hook, uint ev, IntPtr h, int obj, int child, uint th, uint t);
  [StructLayout(LayoutKind.Sequential)] public struct MSG { public IntPtr h; public uint m; public IntPtr w, l; public uint t; public int x, y; }
  [DllImport("user32.dll")] public static extern IntPtr SetWinEventHook(uint a, uint b, IntPtr mod, WinEvent cb, uint pid, uint th, uint f);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern IntPtr CreateWindowEx(int ex, string c, string n, uint st, int x, int y, int w, int h, IntPtr p, IntPtr m, IntPtr i, IntPtr l);
  [DllImport("user32.dll")] public static extern int GetMessage(out MSG m, IntPtr h, uint a, uint b);
  [DllImport("user32.dll")] public static extern IntPtr DispatchMessage(ref MSG m);
  [DllImport("powrprof.dll")] public static extern bool SetSuspendState(bool hib, bool force, bool wake);
}

[ComImport, Guid("bcc18b79-ba16-442f-80c4-8a59c30c463b"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IImageFactory { [PreserveSig] int GetImage(W.SIZE size, int flags, out IntPtr hbm); }
[ComImport, Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IPropertyStore {
  [PreserveSig] int GetCount(out uint c); [PreserveSig] int GetAt(uint i, out W.PKEY k);
  [PreserveSig] int GetValue(ref W.PKEY k, out W.PROPVARIANT v); [PreserveSig] int SetValue(ref W.PKEY k, ref W.PROPVARIANT v); [PreserveSig] int Commit();
}
[ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class MMDeviceEnumerator { }
[ComImport, Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDeviceEnumerator { [PreserveSig] int NotImpl1(); [PreserveSig] int GetDefaultAudioEndpoint(int flow, int role, out IMMDevice d); }
[ComImport, Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDevice { [PreserveSig] int Activate(ref Guid iid, int ctx, IntPtr p, [MarshalAs(UnmanagedType.IUnknown)] out object o); }
[ComImport, Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IAudioEndpointVolume {
  [PreserveSig] int A(); [PreserveSig] int B(); [PreserveSig] int C(); [PreserveSig] int D(); 
  [PreserveSig] int SetMasterVolumeLevelScalar(float v, IntPtr ctx); [PreserveSig] int E(); [PreserveSig] int GetMasterVolumeLevelScalar(out float v);
  [PreserveSig] int F(); [PreserveSig] int G(); [PreserveSig] int H(); [PreserveSig] int I();
  [PreserveSig] int SetMute([MarshalAs(UnmanagedType.Bool)] bool m, IntPtr ctx); [PreserveSig] int GetMute([MarshalAs(UnmanagedType.Bool)] out bool m);
}

// WinRT through reflection, so no Windows SDK is needed to compile.
static class Rt {
  static readonly Assembly A = TryLoad();
  static Assembly TryLoad() { try { return Assembly.Load("System.Runtime.WindowsRuntime, Version=4.0.0.0, Culture=neutral, PublicKeyToken=b77a5c561934e089"); } catch { return null; } }
  public static Type T(string n, string asm) { try { return Type.GetType(n + ", " + asm + ", ContentType=WindowsRuntime"); } catch { return null; } }
  public static object Wait(object op, Type result) {
    var m = A.GetType("System.WindowsRuntimeSystemExtensions").GetMethods().First(x => x.Name == "AsTask" && x.GetParameters().Length == 1 && x.GetParameters()[0].ParameterType.Name == "IAsyncOperation`1");
    var t = (System.Threading.Tasks.Task)m.MakeGenericMethod(result).Invoke(null, new[] { op });
    if (!t.Wait(4000)) throw new TimeoutException();
    return t.GetType().GetProperty("Result").GetValue(t, null);
  }
  public static Stream AsStream(object s) {
    var m = A.GetType("System.IO.WindowsRuntimeStreamExtensions").GetMethods().First(x => x.Name == "AsStream" && x.GetParameters().Length == 1);
    return (Stream)m.Invoke(null, new[] { s });
  }
  public static object P(Type t, object o, string n) { return t.GetProperty(n).GetValue(o, null); }
}

static class Helper {
  static readonly object OutLock = new object();
  static readonly JavaScriptSerializer J = new JavaScriptSerializer { MaxJsonLength = int.MaxValue };
  static int own; static volatile bool hide, peek; static int padTop, padBottom;
  static readonly string StateFile = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Meniscus", "taskbar.txt");

  // Console.OutputEncoding throws when there is no console window, so write to the pipe directly.
  static readonly StreamWriter Out = new StreamWriter(Console.OpenStandardOutput(), new UTF8Encoding(false));
  static void Send(object o) { lock (OutLock) { Out.Write(new JavaScriptSerializer { MaxJsonLength = int.MaxValue }.Serialize(o) + "\n"); Out.Flush(); } }
  static Dictionary<string, object> D(params object[] kv) { var d = new Dictionary<string, object>(); for (int i = 0; i < kv.Length; i += 2) d[(string)kv[i]] = kv[i + 1]; return d; }

  // No STA here: an STA thread that is not pumping messages stalls every system-wide broadcast.
  [MTAThread] static int Main(string[] a) {
    try { W.SetProcessDpiAwarenessContext(new IntPtr(-4)); } catch { }
    if (a.Length > 0 && a[0] == "--restore") { Restore(); return 0; }
    if (a.Length > 0) int.TryParse(a[0], out own);
    var input = new StreamReader(Console.OpenStandardInput(), new UTF8Encoding(false));
    var pump = new Thread(Pump) { IsBackground = true }; pump.Start(); ready.WaitOne(3000);
    Loop(WatchWindows, () => pace); Loop(WatchMedia, () => Math.Max(1500, pace * 2));
    string line;
    while ((line = input.ReadLine()) != null) {
      Dictionary<string, object> m;
      try { m = J.Deserialize<Dictionary<string, object>>(line); } catch { continue; }
      var t = new Thread(() => {
        try { Send(D("id", m["id"], "ok", true, "r", Run((string)m["cmd"], m))); }
        catch (Exception e) { Send(D("id", m["id"], "ok", false, "error", (e.InnerException ?? e).Message)); }
      });
      var c = (string)m["cmd"]; // only the shell and search objects need an STA
      t.IsBackground = true; t.SetApartmentState(c == "apps" || c == "icon" || c == "search" ? ApartmentState.STA : ApartmentState.MTA); t.Start();
      // Order matters for these; the rest may overlap.
      if ((string)m["cmd"] == "taskbar" || (string)m["cmd"] == "volume") t.Join(3000);
    }
    hide = false; Restore();
    return 0;
  }
  static volatile int pace = 600;
  static void Loop(Action f, Func<int> ms) {
    var t = new Thread(() => { while (true) { try { f(); } catch { } Thread.Sleep(ms()); } });
    t.IsBackground = true; t.SetApartmentState(ApartmentState.MTA); t.Start();
  }

  static object Run(string cmd, Dictionary<string, object> m) {
    Func<string, string> s = k => m.ContainsKey(k) && m[k] != null ? m[k].ToString() : null;
    Func<string, int> n = k => Convert.ToInt32(m[k]);
    Func<IntPtr> h = () => new IntPtr(Convert.ToInt64(m["hwnd"]));
    switch (cmd) {
      case "ping": return "pong";
      case "pace": pace = Math.Max(300, Math.Min(5000, n("ms"))); return pace;
      case "taskbar": padTop = n("top"); padBottom = n("bottom"); peek = (bool)m["peek"]; if ((bool)m["hide"]) Hide(); else { hide = false; Restore(); } return TaskbarVisible();
      case "taskbarVisible": return TaskbarVisible();
      case "workarea": var wa = Work(); return new[] { wa.L, wa.T, wa.R, wa.B };
      case "apps": return Apps();
      case "icon": return Icon(s("app"), s("out"), n("size"));
      case "activate": Activate(h()); return true;
      case "minimize": W.ShowWindowAsync(h(), 6); return true;
      case "close": W.PostMessage(h(), 0x10, IntPtr.Zero, IntPtr.Zero); return true;
      case "desktop": PinToDesktop(h()); return true;
      case "volume": return Volume(m);
      case "brightness": return Brightness(m.ContainsKey("set") ? (int?)n("set") : null);
      case "key": W.keybd_event((byte)n("vk"), 0, 1, IntPtr.Zero); W.keybd_event((byte)n("vk"), 0, 3, IntPtr.Zero); return true;
      case "radios": return Radios(s("kind"), m.ContainsKey("on") ? (bool?)m["on"] : null);
      case "net": return Net();
      case "search": return Search(s("q"));
      case "wallpaper": if (s("set") != null) { if (!W.SpiStr(0x14, 0, new StringBuilder(s("set")), 3)) throw new Exception("Windows refused the wallpaper"); } return Wallpaper();
      case "dark": return Dark(m.ContainsKey("set") ? (bool?)m["set"] : null);
      case "lock": return W.LockWorkStation();
      case "sleep": return W.SetSuspendState(false, false, false);
    }
    throw new Exception("unknown command " + cmd);
  }

  // ---- Taskbar ----
  static IntPtr Tray() { return W.FindWindow("Shell_TrayWnd", null); }
  static bool TaskbarVisible() { var t = Tray(); return t != IntPtr.Zero && W.IsWindowVisible(t); }
  static int BarState() { var d = new W.APPBARDATA(); d.cbSize = Marshal.SizeOf(d); return (int)W.SHAppBarMessage(4, ref d); }
  static void BarState(int v) { var d = new W.APPBARDATA(); d.cbSize = Marshal.SizeOf(d); d.hWnd = Tray(); d.lParam = new IntPtr(v); W.SHAppBarMessage(10, ref d); }
  static W.RECT Work() { var r = new W.RECT(); W.SpiRect(0x30, 0, ref r, 0); return r; }
  static void Hide() {
    if (!File.Exists(StateFile)) {
      var w = Work(); Directory.CreateDirectory(Path.GetDirectoryName(StateFile));
      File.WriteAllText(StateFile, string.Join(" ", new[] { BarState(), w.L, w.T, w.R, w.B }));
    }
    hide = true;
    for (int i = 0; i < 8; i++) { Enforce(); if (peek) break; Thread.Sleep(60); if (i > 1 && !TaskbarVisible()) break; }
  }
  static void Enforce() {
    if (!hide) return;
    var t = Tray(); if (t == IntPtr.Zero) return;
    if (peek) { if (BarState() != 0) BarState(0); if (!W.IsWindowVisible(t)) W.ShowWindow(t, 5); return; }
    if (BarState() != 1) BarState(1); // Explorer shows the bar again after every state change, so change it only once
    if (W.IsWindowVisible(t)) W.ShowWindow(t, 0);
    if (t != hooked) { hooked = t; barKey = ""; } // Explorer restarted and forgot our reservations
    Reserve();
  }
  // Two invisible "app bars" ask Windows to keep maximised windows clear of the menu bar and dock.
  static readonly IntPtr[] bars = new IntPtr[2]; static readonly bool[] added = new bool[2]; static string barKey = ""; static IntPtr hooked;
  static readonly ManualResetEvent ready = new ManualResetEvent(false); static W.WinEvent onShow;
  static W.APPBARDATA Bar(int i) { var d = new W.APPBARDATA { hWnd = bars[i], msg = 0x8001, edge = i == 0 ? 1u : 3u }; d.cbSize = Marshal.SizeOf(d); return d; }
  static void Reserve() {
    int w = W.GetSystemMetrics(0), h = W.GetSystemMetrics(1); var key = padTop + " " + padBottom + " " + w + " " + h; if (key == barKey) return;
    if (barKey == "") added[0] = added[1] = false; barKey = key;
    for (int i = 0; i < 2; i++) {
      var d = Bar(i); int pad = i == 0 ? padTop : padBottom;
      if (added[i] && pad == 0) { W.SHAppBarMessage(1, ref d); added[i] = false; } if (pad == 0) continue;
      if (!added[i]) { W.SHAppBarMessage(0, ref d); added[i] = true; }
      d.rc = i == 0 ? new W.RECT { L = 0, T = 0, R = w, B = pad } : new W.RECT { L = 0, T = h - pad, R = w, B = h }; W.SHAppBarMessage(3, ref d);
    }
  }
  static void Unreserve() { for (int i = 0; i < 2; i++) if (added[i]) { var d = Bar(i); W.SHAppBarMessage(1, ref d); added[i] = false; } barKey = ""; }
  static void Pump() {
    for (int i = 0; i < 2; i++) bars[i] = W.CreateWindowEx(0x80, "Static", "Meniscus space", 0x80000000, 0, 0, 0, 0, IntPtr.Zero, IntPtr.Zero, IntPtr.Zero, IntPtr.Zero);
    onShow = (k, e, h, o, c, th, tm) => { if (o == 0 && hide && !peek && h == Tray()) W.ShowWindow(h, 0); }; // the moment Explorer shows it, hide it
    W.SetWinEventHook(0x8002, 0x8002, IntPtr.Zero, onShow, 0, 0, 2); ready.Set();
    W.MSG m; while (W.GetMessage(out m, IntPtr.Zero, 0, 0) > 0) W.DispatchMessage(ref m);
  }
  static void Restore() {
    Unreserve(); var t = Tray();
    if (File.Exists(StateFile)) {
      try {
        var p = File.ReadAllText(StateFile).Split(' ').Select(int.Parse).ToArray();
        var r = new W.RECT { L = p[1], T = p[2], R = p[3], B = p[4] };
        BarState(p[0]); W.ShowWindow(t, 5); W.SpiRect(0x2F, 0, ref r, 2);
      } catch { BarState(0); }
      try { File.Delete(StateFile); } catch { }
    }
    if (t != IntPtr.Zero) W.ShowWindow(t, 5);
  }

  // ---- Windows ----
  static string last = ""; static readonly Dictionary<uint, string> exes = new Dictionary<uint, string>();
  static string Exe(uint pid) {
    string e; if (exes.TryGetValue(pid, out e)) return e;
    var p = W.OpenProcess(0x1000, false, pid); e = "";
    if (p != IntPtr.Zero) { var sb = new StringBuilder(1024); int n = 1024; if (W.QueryFullProcessImageName(p, 0, sb, ref n)) e = sb.ToString(); W.CloseHandle(p); }
    return exes[pid] = e;
  }
  static string Aumid(IntPtr h) {
    var iid = typeof(IPropertyStore).GUID; IPropertyStore st;
    if (W.SHGetPropertyStoreForWindow(h, ref iid, out st) != 0 || st == null) return "";
    try {
      var k = new W.PKEY { fmt = new Guid("9F4C2855-9F79-4B39-A8D0-E1D42DE1D5F3"), pid = 5 }; W.PROPVARIANT v;
      if (st.GetValue(ref k, out v) != 0) return "";
      var r = v.vt == 31 ? Marshal.PtrToStringUni(v.p) : ""; W.PropVariantClear(ref v); return r ?? "";
    } finally { Marshal.ReleaseComObject(st); }
  }
  static string Cls(IntPtr h) { var sb = new StringBuilder(128); W.GetClassName(h, sb, 128); return sb.ToString(); }
  static void WatchWindows() {
    Enforce();
    var list = new List<object>(); var pids = new HashSet<uint>(); var fg = W.GetForegroundWindow();
    W.EnumWindows((h, l) => {
      if (!W.IsWindowVisible(h)) return true;
      long ex = W.GetWindowLongPtr(h, -20).ToInt64();
      if ((ex & 0x80) != 0 || (W.GetWindow(h, 4) != IntPtr.Zero && (ex & 0x40000) == 0)) return true;
      int cloaked; if (W.DwmGetWindowAttribute(h, 14, out cloaked, 4) == 0 && cloaked != 0) return true;
      var sb = new StringBuilder(256); if (W.GetWindowText(h, sb, 256) == 0) return true;
      var c = Cls(h); if (c == "Progman" || c == "WorkerW" || c == "Windows.UI.Core.CoreWindow") return true;
      uint pid; W.GetWindowThreadProcessId(h, out pid); if (pid == own) return true;
      pids.Add(pid);
      list.Add(D("hwnd", h.ToInt64(), "title", sb.ToString(), "exe", Exe(pid), "aumid", Aumid(h), "min", W.IsIconic(h)));
      return true;
    }, IntPtr.Zero);
    foreach (var k in exes.Keys.Where(x => !pids.Contains(x)).ToList()) exes.Remove(k); // pids get reused
    uint fp = 0; if (fg != IntPtr.Zero) W.GetWindowThreadProcessId(fg, out fp);
    W.RECT r; bool full = false, covered = false; var fc = fg == IntPtr.Zero ? "" : Cls(fg);
    if (fp != 0 && fp != own && fc != "Progman" && fc != "WorkerW" && fc != "Windows.UI.Core.CoreWindow" && fc != "XamlExplorerHostIslandWindow" && W.GetWindowRect(fg, out r)) {
      int sw = W.GetSystemMetrics(0), sh = W.GetSystemMetrics(1); full = r.L <= 0 && r.T <= 0 && r.R >= sw && r.B >= sh;
      covered = r.L <= 0 && r.T <= padTop && r.R >= sw && r.B >= sh - padBottom; // maximised: the widgets cannot be seen
    }
    var o = D("ev", "windows", "list", list, "fg", fg.ToInt64(), "fgOwn", fp == own, "full", full, "covered", covered);
    var s = J.Serialize(o); if (s != last) { last = s; Send(o); }
  }
  static void Activate(IntPtr h) {
    if (W.IsIconic(h)) W.ShowWindowAsync(h, 9);
    // A tap of Alt is what lets a background process hand focus to another window.
    W.keybd_event(0x12, 0, 0, IntPtr.Zero); W.keybd_event(0x12, 0, 2, IntPtr.Zero);
    W.SetForegroundWindow(h);
  }
  static void PinToDesktop(IntPtr h) {
    var p = W.FindWindow("Progman", null);
    if (p != IntPtr.Zero) W.SetWindowLongPtr(h, -8, p); // owned by the desktop, so Win+D keeps it
    W.SetWindowPos(h, new IntPtr(1), 0, 0, 0, 0, 0x13);
  }

  // ---- Apps ----
  static object Apps() {
    var r = new List<object>();
    dynamic sh = Activator.CreateInstance(Type.GetTypeFromProgID("Shell.Application"));
    dynamic items = sh.NameSpace("shell:AppsFolder").Items(); int c = items.Count;
    for (int i = 0; i < c; i++) {
      try {
        dynamic it = items.Item(i); string target = "";
        try { target = (it.ExtendedProperty("System.Link.TargetParsingPath") as string) ?? ""; } catch { }
        r.Add(D("id", (string)it.Path, "name", (string)it.Name, "target", target));
      } catch { }
    }
    return r;
  }
  static object Icon(string app, string outp, int size) {
    var iid = typeof(IImageFactory).GUID; IImageFactory f; IntPtr hb;
    W.SHCreateItemFromParsingName(app, IntPtr.Zero, ref iid, out f);
    try {
      int hr = f.GetImage(new W.SIZE { W = size, H = size }, 4, out hb); // icon only
      if (hr != 0) Marshal.ThrowExceptionForHR(hr);
    } finally { Marshal.ReleaseComObject(f); }
    var dc = W.GetDC(IntPtr.Zero);
    try {
      W.BITMAP b; W.GetObject(hb, Marshal.SizeOf(typeof(W.BITMAP)), out b);
      var bi = new W.BMIH { size = 40, w = b.w, h = -b.h, planes = 1, bpp = 32 }; var px = new byte[b.w * b.h * 4];
      W.GetDIBits(dc, hb, 0, (uint)b.h, px, ref bi, 0);
      bool alpha = false; for (int i = 3; i < px.Length; i += 4) if (px[i] != 0) { alpha = true; break; }
      if (!alpha) for (int i = 3; i < px.Length; i += 4) px[i] = 255;
      using (var bmp = new Bitmap(b.w, b.h, PixelFormat.Format32bppPArgb)) {
        var d = bmp.LockBits(new Rectangle(0, 0, b.w, b.h), ImageLockMode.WriteOnly, PixelFormat.Format32bppPArgb);
        Marshal.Copy(px, 0, d.Scan0, px.Length); bmp.UnlockBits(d); bmp.Save(outp, ImageFormat.Png);
      }
    } finally { W.ReleaseDC(IntPtr.Zero, dc); W.DeleteObject(hb); }
    return outp;
  }

  // ---- Sound, screen, radios ----
  static object Volume(Dictionary<string, object> m) {
    var en = (IMMDeviceEnumerator)new MMDeviceEnumerator(); IMMDevice d;
    if (en.GetDefaultAudioEndpoint(0, 1, out d) != 0 || d == null) return null;
    var iid = typeof(IAudioEndpointVolume).GUID; object o; if (d.Activate(ref iid, 23, IntPtr.Zero, out o) != 0) return null;
    var v = (IAudioEndpointVolume)o; float f; bool mute;
    if (m.ContainsKey("set")) { v.SetMasterVolumeLevelScalar(Math.Max(0f, Math.Min(1f, Convert.ToSingle(m["set"]) / 100f)), IntPtr.Zero); v.SetMute(false, IntPtr.Zero); }
    if (m.ContainsKey("mute")) v.SetMute((bool)m["mute"], IntPtr.Zero);
    v.GetMasterVolumeLevelScalar(out f); v.GetMute(out mute);
    return D("level", (int)Math.Round(f * 100), "mute", mute);
  }
  static object Brightness(int? set) {
    try {
      if (set != null) using (var q = new ManagementObjectSearcher("root\\WMI", "SELECT * FROM WmiMonitorBrightnessMethods"))
        foreach (ManagementObject o in q.Get()) o.InvokeMethod("WmiSetBrightness", new object[] { (uint)1, (byte)Math.Max(0, Math.Min(100, set.Value)) });
      using (var q = new ManagementObjectSearcher("root\\WMI", "SELECT CurrentBrightness FROM WmiMonitorBrightness"))
        foreach (ManagementObject o in q.Get()) return Convert.ToInt32(o["CurrentBrightness"]);
    } catch (ManagementException) { }
    return null; // desktop monitors have no software brightness here
  }
  static object Radios(string kind, bool? on) {
    var t = Rt.T("Windows.Devices.Radios.Radio", "Windows.System.Devices"); var r = new Dictionary<string, object>(); if (t == null) return r;
    var lt = typeof(IReadOnlyList<>).MakeGenericType(t);
    foreach (var x in (IEnumerable)Rt.Wait(t.GetMethod("GetRadiosAsync").Invoke(null, null), lt)) {
      var k = Rt.P(t, x, "Kind").ToString();
      if (on != null && k == kind) {
        var st = Rt.T("Windows.Devices.Radios.RadioState", "Windows.System.Devices"); var ac = Rt.T("Windows.Devices.Radios.RadioAccessStatus", "Windows.System.Devices");
        var res = Rt.Wait(t.GetMethod("SetStateAsync").Invoke(x, new[] { Enum.Parse(st, on.Value ? "On" : "Off") }), ac);
        if (res.ToString() != "Allowed") throw new Exception("Windows did not allow the change");
      }
      r[k] = Rt.P(t, x, "State").ToString() == "On";
    }
    return r;
  }
  static object Net() {
    foreach (var type in new[] { NetworkInterfaceType.Ethernet, NetworkInterfaceType.Wireless80211 })
      foreach (var i in NetworkInterface.GetAllNetworkInterfaces())
        if (i.NetworkInterfaceType == type && i.OperationalStatus == OperationalStatus.Up && i.GetIPProperties().GatewayAddresses.Count > 0) return type == NetworkInterfaceType.Ethernet ? "ethernet" : "wifi";
    return "off";
  }

  // ---- Now playing ----
  static string mKey = "-", track, artCache; static int artTries;
  static void WatchMedia() {
    const string N = "Windows.Media.Control.GlobalSystemMediaTransportControlsSession";
    var mt = Rt.T(N + "Manager", "Windows.Media.Control"); if (mt == null) { Thread.Sleep(60000); return; }
    var st = Rt.T(N, "Windows.Media.Control"); var pt = Rt.T(N + "MediaProperties", "Windows.Media.Control"); var bt = Rt.T(N + "PlaybackInfo", "Windows.Media.Control");
    var mgr = Rt.Wait(mt.GetMethod("RequestAsync").Invoke(null, null), mt); var s = mt.GetMethod("GetCurrentSession").Invoke(mgr, null);
    if (s == null) { if (mKey != "") { mKey = ""; Send(D("ev", "media", "media", null)); } return; }
    var p = Rt.Wait(st.GetMethod("TryGetMediaPropertiesAsync").Invoke(s, null), pt);
    var title = (string)Rt.P(pt, p, "Title"); var artist = (string)Rt.P(pt, p, "Artist");
    bool playing = Rt.P(bt, st.GetMethod("GetPlaybackInfo").Invoke(s, null), "PlaybackStatus").ToString() == "Playing";
    if (track != title + "|" + artist) { track = title + "|" + artist; artCache = null; artTries = 0; }
    string art = artCache; var key = track + "|" + playing;
    if (artTries++ < 4) try { // players often publish the cover a moment after the title; after that it will not change
      var th = Rt.P(pt, p, "Thumbnail");
      if (th != null) {
        var rt = Rt.T("Windows.Storage.Streams.IRandomAccessStreamReference", "Windows.Storage.Streams"); var wt = Rt.T("Windows.Storage.Streams.IRandomAccessStreamWithContentType", "Windows.Storage.Streams");
        using (var str = Rt.AsStream(Rt.Wait(rt.GetMethod("OpenReadAsync").Invoke(th, null), wt))) using (var ms = new MemoryStream()) { str.CopyTo(ms); art = artCache = Convert.ToBase64String(ms.ToArray()); }
      }
    } catch { }
    key += art == null ? 0 : art.Length;
    if (key == mKey) return; mKey = key;
    Send(D("ev", "media", "media", string.IsNullOrEmpty(title) ? null : D("title", title, "artist", artist, "playing", playing, "art", art)));
  }

  // ---- Files, wallpaper, light/dark ----
  static object Search(string q) {
    var r = new List<object>(); q = new string((q ?? "").Where(c => char.IsLetterOrDigit(c) || c == ' ' || c == '.' || c == '-').ToArray()).Trim(); if (q.Length < 2) return r;
    dynamic con = Activator.CreateInstance(Type.GetTypeFromProgID("ADODB.Connection"));
    con.Open("Provider=Search.CollatorDSO;Extended Properties='Application=Windows';");
    try {
      dynamic rs = con.Execute("SELECT TOP 60 System.ItemNameDisplay, System.ItemPathDisplay FROM SystemIndex WHERE scope='file:' AND System.FileName LIKE '%" + q + "%' ORDER BY System.DateModified DESC");
      while (!rs.EOF && r.Count < 8) {
        var path = rs.Fields.Item(1).Value as string; // skip app internals; Start menu entries already show up as apps
        if (path != null && path.IndexOf("\\AppData\\", StringComparison.OrdinalIgnoreCase) < 0 && path.IndexOf("\\Start Menu\\", StringComparison.OrdinalIgnoreCase) < 0) r.Add(D("name", rs.Fields.Item(0).Value as string, "path", path));
        rs.MoveNext();
      }
    } finally { con.Close(); }
    return r;
  }
  static object Wallpaper() { var sb = new StringBuilder(520); W.SpiStr(0x73, 520, sb, 0); return sb.ToString(); }
  static object Dark(bool? set) {
    const string K = @"HKEY_CURRENT_USER\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize";
    if (set != null) {
      foreach (var v in new[] { "AppsUseLightTheme", "SystemUsesLightTheme" }) Registry.SetValue(K, v, set.Value ? 0 : 1, RegistryValueKind.DWord);
      IntPtr x; W.SendMessageTimeout(new IntPtr(0xffff), 0x1A, IntPtr.Zero, "ImmersiveColorSet", 2, 500, out x);
    }
    return Convert.ToInt32(Registry.GetValue(K, "AppsUseLightTheme", 1) ?? 1) == 0;
  }
}
