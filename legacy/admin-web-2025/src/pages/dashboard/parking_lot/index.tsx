import { useState } from "react";
import { Button, Stack } from "react-bootstrap";
import { AuthGuard } from "../../../components/auth/AuthGuard";
import DashboardLayout from "../../../components/common/DashboardLayout";
import { ParkingLotCreateUpdateDialog } from "../../../components/parking-lot/ParkingLotCreateUpdateDialog";
import { ParkingLotDisplay } from "../../../components/parking-lot/ParkingLotDisplay";

export function ParkingLotDashboardIndex() {
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [tableRefreshTrigger, setTableRefreshTrigger] = useState(1);

  return (
    <>
      <AuthGuard />

      <DashboardLayout headerName="Parking Lot">
        <Stack direction="horizontal" className="my-3">
          <Button
            variant="primary"
            className="ms-auto"
            onClick={() => setShowCreateDialog(true)}
          >
            CREATE
          </Button>
        </Stack>

        <ParkingLotCreateUpdateDialog
          mode="CREATE"
          show={showCreateDialog}
          onHide={() => setShowCreateDialog(false)}
          onSubmit={() => {
            setTableRefreshTrigger((p) => p + 1);
          }}
        />

        <ParkingLotDisplay key={tableRefreshTrigger} />
      </DashboardLayout>
    </>
  );
}
