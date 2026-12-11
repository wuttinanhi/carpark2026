import { useContext } from "react";
import { Container, Nav, Navbar } from "react-bootstrap";
import { useNavigate } from "react-router";
import { AdminAuthContext } from "../contexts/admin-context";

export function AppNavbar() {
  const nav = useNavigate();
  const adminAuthContext = useContext(AdminAuthContext);

  return (
    <Navbar collapseOnSelect expand="lg" className="bg-body-tertiary">
      <Container fluid>
        <Navbar.Brand href="#">Car Parking Reservation System</Navbar.Brand>

        <Navbar.Toggle aria-controls="responsive-navbar-nav" />

        <Navbar.Collapse id="responsive-navbar-nav">
          <Nav className="me-auto">
            <Nav.Link href="/dashboard/parking_lot">Lots</Nav.Link>

            <Nav.Link href="/dashboard/car">Car</Nav.Link>

            <Nav.Link href="/dashboard/reservation">Reservation</Nav.Link>

            <Nav.Link href="/dashboard/payment">Payment</Nav.Link>

            <Nav.Link href="/dashboard/chat">Chat</Nav.Link>

            <Nav.Link href="/dashboard/user">User</Nav.Link>

            <Nav.Link href="/dashboard/Setting">Setting</Nav.Link>

            {/* <NavDropdown title="Dropdown" id="collapsible-nav-dropdown">
              <NavDropdown.Item href="#action/3.1">Action</NavDropdown.Item>
              <NavDropdown.Item href="#action/3.2">
                Another action
              </NavDropdown.Item>
              <NavDropdown.Item href="#action/3.3">Something</NavDropdown.Item>
              <NavDropdown.Divider />
              <NavDropdown.Item href="#action/3.4">
                Separated link
              </NavDropdown.Item>
            </NavDropdown> */}
          </Nav>

          <Nav>
            {/* <Nav.Link href="#deets">More deets</Nav.Link> */}

            <Nav.Link
              eventKey={2}
              href="#"
              className="text-danger"
              onClick={() => {
                adminAuthContext.logoutAdmin();
                setTimeout(() => {
                  nav("/");
                }, 1000);
              }}
            >
              Logout
            </Nav.Link>
          </Nav>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
}
