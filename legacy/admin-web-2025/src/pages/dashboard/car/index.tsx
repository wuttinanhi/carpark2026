import { useState } from "react";
import { Button } from "react-bootstrap";
import { AuthGuard } from "../../../components/auth/AuthGuard";
import { CarCreateUpdateDialog } from "../../../components/car/CarCreateUpdateDialog";
import { CarTable } from "../../../components/car/CarTable";
import DashboardLayout from "../../../components/common/DashboardLayout";

export function CarDashboardIndex() {
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [tableRefreshTrigger, setTableRefreshTrigger] = useState(1);

  return (
    <>
      <AuthGuard />

      <DashboardLayout headerName="Car">
        <Button variant="primary" onClick={() => setShowCreateDialog(true)}>
          CREATE
        </Button>

        <CarCreateUpdateDialog
          mode="CREATE"
          show={showCreateDialog}
          onHide={() => setShowCreateDialog(false)}
          onSubmit={() => {
            setTableRefreshTrigger((p) => p + 1);
          }}
        />

        <CarTable key={tableRefreshTrigger} />
      </DashboardLayout>
    </>
  );
}
