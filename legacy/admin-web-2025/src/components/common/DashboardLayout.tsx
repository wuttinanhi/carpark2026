import { useContext, type JSX } from "react";
import { Col, Row } from "react-bootstrap";
import { AdminAuthContext } from "../contexts/admin-context";
import { AppNavbar } from "./AppNavbar";

export interface DashboardLayoutProps {
  headerName?: string;
  children: JSX.Element | JSX.Element[];
}

export default function DashboardLayout({
  headerName,
  children,
}: DashboardLayoutProps) {
  const adminAuthContext = useContext(AdminAuthContext);

  if (!adminAuthContext || !adminAuthContext.isLoggedIn) {
    return <p>Admin not logged in</p>;
  }

  return (
    <>
      <AppNavbar />
      {/* <Container className="mx-auto">
    
      </Container> */}
      {/* className="vh-80" */}

      {/* vh-90 */}

      <Row className="m-0 p-0">
        <Col className="h-100">
          <div className="h-100 mb-5">
            <div className="m-2 mx-5">
              {headerName && <h1 className="my-5">{headerName}</h1>}

              {children}
            </div>
          </div>
        </Col>
      </Row>
    </>
  );
}
