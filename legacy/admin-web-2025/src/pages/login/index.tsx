import LoginForm from "../../components/auth/LoginForm";

export function LoginIndex() {
  return (
    <div className="bg-light vh-100 vw-100">
      <div className="row mx-0 my-auto">
        <div className="w-25 mx-auto" style={{ marginTop: "30vh" }}>
          <LoginForm />
        </div>
      </div>
    </div>
  );
}
