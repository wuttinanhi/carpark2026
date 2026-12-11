import type { ICar } from "car-parking-reservation-library";
import { useContext, useState } from "react";
import { Button, Modal } from "react-bootstrap";
import { ServiceContext } from "../services/service.context";

interface ICarDeleteButtonProps {
  car: ICar;
  afterDelete?: () => void;
}

export function CarDeleteButton({ car, afterDelete }: ICarDeleteButtonProps) {
  const serviceContext = useContext(ServiceContext);

  const [showDialog, setShowDialog] = useState(false);

  const handleClose = () => setShowDialog(false);
  const handleShow = () => setShowDialog(true);

  function handleConfirm() {
    serviceContext.carService.adminRemoveCar(car.id).then(() => {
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
            Delete car
          </Modal.Title>
        </Modal.Header>

        <Modal.Body>
          <p>Are you sure want to delete this car?</p>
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
