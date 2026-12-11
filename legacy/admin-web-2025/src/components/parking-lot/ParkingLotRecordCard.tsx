import type { IParkingLot } from "car-parking-reservation-library";
import { useState } from "react";
import { Card } from "react-bootstrap";
import { ParkingLotCreateUpdateDialog } from "./ParkingLotCreateUpdateDialog";

export interface ParkingLotRecordProps {
  data: IParkingLot;
}

export function ParkingLotRecordCard({ data }: ParkingLotRecordProps) {
  const [showUpdateDialog, setShowUpdateDialog] = useState(false);
  const [parkingLot, setParkingLot] = useState<IParkingLot>(data);
  const [deleted, setDeleted] = useState(false);

  function renderColor() {
    if (parkingLot && parkingLot.open_status === false) return "secondary";
    if (parkingLot && parkingLot.available === false) return "danger";
    if (parkingLot && parkingLot.available === true) return "success";

    return "danger";
  }

  function onDialogHide() {
    setShowUpdateDialog(false);
  }

  function onSubmit(newParkingLot: IParkingLot) {
    // console.log("ParkingLotCard->onSubmit->newParkingLot", newParkingLot);
    setParkingLot((p) => ({ ...p, ...newParkingLot }));
  }

  function onDelete() {
    setDeleted(true);
  }

  if (deleted) {
    return null;
  }

  return (
    <>
      <Card
        bg={renderColor()}
        text="white"
        className="p-1"
        style={{ width: "15rem", height: "10rem" }}
        onClick={() => setShowUpdateDialog(true)}
      >
        <Card.Body>
          <Card.Title>
            #{parkingLot.id} {parkingLot.location}
          </Card.Title>

          <Card.Subtitle className="my-2">
            {parkingLot.car && parkingLot.user && (
              <>
                <Card.Text className="pt-2">
                  Car: {parkingLot.car.license_plate} ({parkingLot.car.type})
                  <br />
                  User: {parkingLot.user.firstname} {parkingLot.user.lastname}
                </Card.Text>
              </>
            )}
          </Card.Subtitle>
        </Card.Body>
      </Card>

      {data && (
        <ParkingLotCreateUpdateDialog
          mode="UPDATE"
          parkingLot={data}
          show={showUpdateDialog}
          onHide={onDialogHide}
          onSubmit={onSubmit}
          onDelete={onDelete}
        />
      )}
    </>
  );
}
