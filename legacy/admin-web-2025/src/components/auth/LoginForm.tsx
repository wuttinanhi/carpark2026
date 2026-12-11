import { useContext, useEffect, useState } from "react";
import { Button, Card } from "react-bootstrap";
import { useNavigate } from "react-router";
import { toast } from "react-toastify";
import { AdminAuthContext } from "../contexts/admin-context";
import { ServiceContext } from "../services/service.context";
import { FormWrapper } from "../wrapper/FormWrapper";

export default function LoginForm() {
  const nav = useNavigate();

  const adminAuthContext = useContext(AdminAuthContext);
  const serviceContext = useContext(ServiceContext);
  const [formData, setFormData] = useState<Record<string, string>>({});

  async function loginWrapper(showAlert = true) {
    try {
      const result = await serviceContext.authService.login({
        email: formData.email,
        password: formData.password,
      });

      console.log("loginWrapper RESULT", result);

      // BaseService.setAdminJWT(result.token);

      adminAuthContext.setAdminJWT(result.token);

      setTimeout(() => {
        nav("/dashboard");
      }, 1000);
    } catch (e: unknown) {
      const err = e as Error;
      console.log("loginWrapper ERROR", e);

      if (!showAlert) return;

      if (err.message.includes("Failed to fetch")) {
        toast("API is offline", {
          type: "error",
          position: "bottom-center",
        });
        return;
      }

      toast(`Error login ${err.name} ${err.message}`, {
        type: "error",
        position: "bottom-center",
      });
    }
  }

  function onSubmit() {
    loginWrapper(true);
  }

  // useEffect(() => {
  //   // if logged in, redirect to dashboard
  //   if (AuthContext && authContext.isLoggedIn) {
  //     // wait for local storage to be updated
  //     setTimeout(() => nav("/dashboard"), 1000);
  //   }
  // }, [authContext, router]);

  useEffect(() => {
    function tryLoginFirst() {
      console.log("trying to login");

      // const localAdminKey = localStorage.getItem("adminKey");
      // if (localAdminKey) {
      //   console.log("got admin key from local storage");
      //   loginWrapper(localAdminKey, false);
      // }

      console.log(
        "LoginForm adminAuthContext.isLoggedIn=",
        adminAuthContext.isLoggedIn
      );

      if (adminAuthContext.isLoggedIn) {
        nav("/dashboard");
      }
    }

    setTimeout(() => {
      tryLoginFirst();
    }, 500);
  }, [adminAuthContext.isLoggedIn, nav]);

  if (!adminAuthContext) {
    return <p>adminAuthContext is not available</p>;
  }

  return (
    <Card border="dark">
      <Card.Header>Car Parking Reservation System</Card.Header>
      <Card.Body>
        <Card.Title>Admin Login</Card.Title>

        <FormWrapper
          formData={formData}
          onFormChange={(data) => setFormData(data)}
          inputTypes={[
            {
              apiField: "email",
              header: "Email",
              type: "text",
              placeholder: "Email",
              required: true,
            },
            {
              apiField: "password",
              header: "Password",
              type: "password",
              placeholder: "Password",
              required: true,
            },
          ]}
        />

        <Button variant="primary" className="mt-3" onClick={onSubmit}>
          Login
        </Button>
      </Card.Body>
    </Card>
  );
}
