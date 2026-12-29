import { AuthForm } from "@/components/AuthForm";

export default function RegisterPage() {
  return (
    <div className="mx-auto flex max-w-6xl items-center justify-center px-4 py-14 sm:px-6">
      <AuthForm mode="register" />
    </div>
  );
}
