import type { IParkingLot } from "car-parking-reservation-library";
import { useContext, useState } from "react";
import { Button, Modal } from "react-bootstrap";
import { ServiceContext } from "../services/service.context";

interface ParkingLotDeleteProps {
  parkingLot: IParkingLot;
  afterDelete?: () => void;
}

export function ParkingLotDeleteButton({
  parkingLot,
  afterDelete,
}: ParkingLotDeleteProps) {
  const serviceContext = useContext(ServiceContext);

  const [showDialog, setShowDialog] = useState(false);

  const handleClose = () => setShowDialog(false);
  const handleShow = () => setShowDialog(true);

  function handleConfirm() {
    serviceContext.parkingLotService
      .adminDelete({
        id: parkingLot.id,
      })
      .then(() => {
        handleClose();

        if (afterDelete) afterDelete();
      });
  }

  return (
    <>
      <Button variant="danger" onClick={handleShow}>
        Delete
      </Button>

      <Modal
        show={showDialog}
        onHide={handleClose}
        size="lg"
        aria-labelledby="contained-modal-title-vcenter"
        centered
      >
        <Modal.Header closeButton>
          <Modal.Title id="contained-modal-title-vcenter">
            Delete Parking Lot
          </Modal.Title>
        </Modal.Header>

        <Modal.Body>
          <p>Are you sure want to delete this parking lot?</p>
        </Modal.Body>

        <Modal.Footer>
          <Button variant="danger fw-bold" onClick={() => handleConfirm()}>
            Confirm
          </Button>

          <Button variant="outline-secondary" onClick={() => handleClose()}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  );
}
