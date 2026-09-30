import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "NOX — Account" },
      { name: "description", content: "Sign in or create an account." },
    ],
  }),
  component: LoginPage,
});

type Mode = "signin" | "signup" | "forgot" | "verify_otp";

function LoginPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("signin");
  const [busy, setBusy] = useState(false);

  // Form fields
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");

  const handleSignin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("تم تسجيل الدخول بنجاح");
    navigate({ to: "/" });
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      toast.error("كلمة المرور غير متطابقة");
      return;
    }
    const nameWords = fullName.trim().split(/\s+/);
    if (nameWords.length < 4) {
      toast.error("يرجى إدخال الاسم الرباعي");
      return;
    }

    setBusy(true);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          phone: phone || null,
        },
      },
    });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    
    // If confirmation is needed
    if (data.user?.identities && data.user.identities.length === 0) {
      toast.error("هذا البريد الإلكتروني مسجل بالفعل");
      return;
    }

    toast.success("تم إرسال رمز التحقق إلى بريدك الإلكتروني");
    setMode("verify_otp");
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني");
    setMode("signin");
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.verifyOtp({
      email,
      token: otp,
      type: "signup",
    });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("تم التحقق من الحساب بنجاح");
    navigate({ to: "/" });
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12" dir="rtl">
      <div className="nox-panel w-full max-w-md p-8 shadow-panel bg-surface">
        <p className="nox-eyebrow text-center mb-2">NOX</p>
        
        {mode === "signin" && (
          <>
            <h1 className="text-center text-2xl font-bold mb-6">تسجيل الدخول</h1>
            <form onSubmit={handleSignin} className="space-y-4">
              <div className="space-y-2 text-right">
                <Label htmlFor="email">البريد الإلكتروني</Label>
                <Input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="bg-surface-2 text-right"
                  dir="ltr"
                />
              </div>
              <div className="space-y-2 text-right">
                <div className="flex justify-between">
                  <button
                    type="button"
                    onClick={() => setMode("forgot")}
                    className="text-xs text-primary hover:underline"
                  >
                    نسيت كلمة المرور؟
                  </button>
                  <Label htmlFor="password">كلمة المرور</Label>
                </div>
                <Input
                  id="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="bg-surface-2 text-right"
                  dir="ltr"
                />
              </div>
              <Button type="submit" className="w-full mt-6" disabled={busy}>
                {busy && <Loader2 className="animate-spin ml-2" />}
                دخول
              </Button>
            </form>
            <div className="mt-6 text-center text-sm">
              <span className="text-muted-foreground">ليس لديك حساب؟ </span>
              <button
                type="button"
                onClick={() => setMode("signup")}
                className="text-primary hover:underline font-medium"
              >
                إنشاء حساب جديد
              </button>
            </div>
          </>
        )}

        {mode === "signup" && (
          <>
            <h1 className="text-center text-2xl font-bold mb-6">إنشاء حساب جديد</h1>
            <form onSubmit={handleSignup} className="space-y-4">
              <div className="space-y-2 text-right">
                <Label htmlFor="fullName">الاسم الرباعي</Label>
                <Input
                  id="fullName"
                  type="text"
                  required
                  placeholder="مثال: أحمد محمد علي حسن"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="bg-surface-2"
                />
              </div>
              <div className="space-y-2 text-right">
                <Label htmlFor="email">البريد الإلكتروني</Label>
                <Input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="bg-surface-2"
                  dir="ltr"
                />
              </div>
              <div className="space-y-2 text-right">
                <Label htmlFor="phone">رقم الهاتف (اختياري)</Label>
                <Input
                  id="phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="bg-surface-2"
                  dir="ltr"
                />
              </div>
              <div className="space-y-2 text-right">
                <Label htmlFor="password">كلمة المرور</Label>
                <Input
                  id="password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="bg-surface-2"
                  dir="ltr"
                />
              </div>
              <div className="space-y-2 text-right">
                <Label htmlFor="confirmPassword">تأكيد كلمة المرور</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="bg-surface-2"
                  dir="ltr"
                />
              </div>
              <Button type="submit" className="w-full mt-6" disabled={busy}>
                {busy && <Loader2 className="animate-spin ml-2" />}
                إنشاء حساب
              </Button>
            </form>
            <div className="mt-6 text-center text-sm">
              <span className="text-muted-foreground">لديك حساب بالفعل؟ </span>
              <button
                type="button"
                onClick={() => setMode("signin")}
                className="text-primary hover:underline font-medium"
              >
                تسجيل الدخول
              </button>
            </div>
          </>
        )}

        {mode === "forgot" && (
          <>
            <h1 className="text-center text-2xl font-bold mb-6">استعادة كلمة المرور</h1>
            <p className="text-center text-sm text-muted-foreground mb-6">
              أدخل بريدك الإلكتروني وسنرسل لك رابطاً لإعادة تعيين كلمة المرور.
            </p>
            <form onSubmit={handleForgot} className="space-y-4">
              <div className="space-y-2 text-right">
                <Label htmlFor="email">البريد الإلكتروني</Label>
                <Input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="bg-surface-2"
                  dir="ltr"
                />
              </div>
              <Button type="submit" className="w-full mt-6" disabled={busy}>
                {busy && <Loader2 className="animate-spin ml-2" />}
                إرسال الرابط
              </Button>
            </form>
            <div className="mt-6 text-center text-sm">
              <button
                type="button"
                onClick={() => setMode("signin")}
                className="text-primary hover:underline font-medium"
              >
                العودة لتسجيل الدخول
              </button>
            </div>
          </>
        )}

        {mode === "verify_otp" && (
          <>
            <h1 className="text-center text-2xl font-bold mb-6">رمز التحقق</h1>
            <p className="text-center text-sm text-muted-foreground mb-6">
              تم إرسال رمز تحقق مكون من 6 أرقام إلى بريدك الإلكتروني. يرجى إدخاله هنا.
            </p>
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="space-y-2 text-right">
                <Label htmlFor="otp">رمز التحقق</Label>
                <Input
                  id="otp"
                  type="text"
                  required
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  className="bg-surface-2 text-center text-lg tracking-widest"
                  dir="ltr"
                />
              </div>
              <Button type="submit" className="w-full mt-6" disabled={busy}>
                {busy && <Loader2 className="animate-spin ml-2" />}
                تأكيد
              </Button>
            </form>
          </>
        )}

        <div className="mt-8">
          <Link
            to="/"
            className="block text-center text-xs text-muted-foreground hover:text-foreground"
          >
            العودة للصفحة الرئيسية
          </Link>
        </div>
      </div>
    </div>
  );
}
