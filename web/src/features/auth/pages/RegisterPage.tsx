import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { errorMessage, isApiError } from "@/lib/api/errors";
import { routes } from "@/lib/routes";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import { z } from "zod";
import { useAuth } from "../auth-context";

const schema = z
  .object({
    fullName: z.string().trim().min(2, "Nhập họ và tên"),
    email: z.string().trim().min(1, "Nhập email").email("Email chưa đúng định dạng"),
    password: z.string().min(8, "Mật khẩu cần ít nhất 8 ký tự"),
    confirm: z.string().min(1, "Nhập lại mật khẩu"),
  })
  .refine((value) => value.password === value.confirm, {
    path: ["confirm"],
    message: "Mật khẩu nhập lại chưa khớp",
  });

type FormValues = z.infer<typeof schema>;
type LocationState = { from?: string } | null;

/** Only invite and attendee paths may survive authentication. */
function safeReturn(from: string | undefined): string {
  if (from && (from.startsWith("/join/") || from.startsWith("/my/"))) return from;
  return routes.myTickets();
}

export function RegisterPage() {
  const { register, status, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as LocationState)?.from;
  const target = safeReturn(from);
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { fullName: "", email: "", password: "", confirm: "" },
    mode: "onBlur",
  });

  if (status === "authenticated") {
    return <Navigate to={user?.role === "ATTENDEE" ? target : routes.dashboard()} replace />;
  }

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      await register(values.fullName.trim(), values.email.trim(), values.password);
      navigate(target, { replace: true });
    } catch (cause) {
      const code = isApiError(cause) ? cause.code : "UNKNOWN";
      setFormError(
        code === "EMAIL_TAKEN"
          ? "Email này đã có tài khoản. Đăng nhập hoặc dùng email khác."
          : errorMessage(code),
      );
    }
  });

  const errors = form.formState.errors;

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-[440px]">
        <div className="mb-6 flex items-center gap-3">
          <img
            src="/icon-192.png"
            alt=""
            width={44}
            height={44}
            className="size-11 shrink-0 rounded-lg"
          />
          <div>
            <p className="text-sm font-semibold text-foreground">qEvent</p>
            <p className="text-xs text-muted-foreground">Tài khoản khách tham dự</p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <h1 className="text-headline text-foreground">Tạo tài khoản</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Nhận vé, mở mã QR tại cổng và tham gia hỏi đáp trong phiên live.
            </p>
          </CardHeader>
          <CardContent>
            <form onSubmit={onSubmit} noValidate>
              <FieldGroup>
                <Field data-invalid={Boolean(errors.fullName)}>
                  <FieldLabel htmlFor="register-name">Họ và tên</FieldLabel>
                  <Input
                    id="register-name"
                    autoComplete="name"
                    placeholder="Nguyễn Văn An"
                    aria-invalid={Boolean(errors.fullName)}
                    {...form.register("fullName")}
                  />
                  <FieldError>{errors.fullName?.message}</FieldError>
                </Field>

                <Field data-invalid={Boolean(errors.email)}>
                  <FieldLabel htmlFor="register-email">Email</FieldLabel>
                  <Input
                    id="register-email"
                    type="email"
                    autoComplete="email"
                    placeholder="ban@example.com"
                    aria-invalid={Boolean(errors.email)}
                    {...form.register("email")}
                  />
                  <FieldError>{errors.email?.message}</FieldError>
                </Field>

                <Field data-invalid={Boolean(errors.password)}>
                  <FieldLabel htmlFor="register-password">Mật khẩu</FieldLabel>
                  <Input
                    id="register-password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Ít nhất 8 ký tự"
                    aria-invalid={Boolean(errors.password)}
                    {...form.register("password")}
                  />
                  <FieldError>{errors.password?.message}</FieldError>
                </Field>

                <Field data-invalid={Boolean(errors.confirm)}>
                  <FieldLabel htmlFor="register-confirm">Nhập lại mật khẩu</FieldLabel>
                  <Input
                    id="register-confirm"
                    type="password"
                    autoComplete="new-password"
                    aria-invalid={Boolean(errors.confirm)}
                    {...form.register("confirm")}
                  />
                  <FieldError>{errors.confirm?.message}</FieldError>
                </Field>

                {formError ? (
                  <Alert className="bg-destructive/5 text-destructive">
                    <AlertDescription className="text-destructive">{formError}</AlertDescription>
                  </Alert>
                ) : null}

                <Button
                  type="submit"
                  size="lg"
                  className="w-full"
                  disabled={form.formState.isSubmitting}
                >
                  {form.formState.isSubmitting ? "Đang tạo tài khoản…" : "Tạo tài khoản"}
                </Button>
              </FieldGroup>
            </form>
          </CardContent>
        </Card>

        <p className="mt-4 text-center text-sm text-muted-foreground">
          Đã có tài khoản?{" "}
          <Link
            to={routes.login()}
            state={{ from }}
            className="font-semibold text-primary hover:underline"
          >
            Đăng nhập
          </Link>
        </p>
      </div>
    </main>
  );
}
