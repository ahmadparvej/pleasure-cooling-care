import LoginForm from "./LoginForm";
import { testLogin } from "@/lib/testLogins";

export default function TechnicianLoginPage() {
  const { email, secret } = testLogin("TECHNICIAN");
  return <LoginForm email={email} pin={secret} />;
}
