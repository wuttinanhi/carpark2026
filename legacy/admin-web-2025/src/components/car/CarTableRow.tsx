import type { ICar } from "car-parking-reservation-library";
import { useState } from "react";
import { Button, Stack } from "react-bootstrap";
import { CarCreateUpdateDialog } from "./CarCreateUpdateDialog";
import { CarDeleteButton } from "./CarDeleteButton";

export interface CarTableRowProps {
  car: ICar;
}

export function CarTableRow(props: CarTableRowProps) {
  const [car, setData] = useState(props.car);

  const [showRow, setShowRow] = useState(true);
  const [showUpdateDialog, setShowUpdateDialog] = useState(false);

  function onCarChange(data: ICar) {
    setData((prev) => ({ ...prev, ...data }));
  }

  function onCarDelete() {
    setShowRow(false);
  }

  if (!showRow) return null;

  return (
    <tr>
      <td>{car.id}</td>
      <td>{car.license_plate}</td>
      <td>{car.type}</td>
      <td>
        {car.user!.firstname} {car.user!.lastname}
      </td>
      <td>
        <Stack direction="horizontal" gap={2}>
          <Button variant="primary" onClick={() => setShowUpdateDialog(true)}>
            Update
          </Button>

          <CarCreateUpdateDialog
            mode="UPDATE"
            car={car}
            show={showUpdateDialog}
            onHide={() => setShowUpdateDialog(false)}
            onSubmit={(newData) => onCarChange(newData)}
          />

          <CarDeleteButton car={car} afterDelete={() => onCarDelete()} />
        </Stack>
      </td>
    </tr>
  );
}
