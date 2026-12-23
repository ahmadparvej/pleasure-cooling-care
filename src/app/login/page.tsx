import LoginForm from "./LoginForm";
import { testLogin } from "@/lib/testLogins";

export default function LoginPage() {
  const { email, secret } = testLogin("OWNER");
  return <LoginForm email={email} password={secret} />;
}
