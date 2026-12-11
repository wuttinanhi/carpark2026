import { useState, type JSX } from "react";
import { Button, Modal } from "react-bootstrap";
import { ErrorRender } from "./ErrorRender";
import { FormWrapper, type IFormWrapperProps } from "./FormWrapper";

export interface IDataDialogProps extends IFormWrapperProps {
  title?: string;
  show: boolean;

  onHide?: () => void;
  onSubmit?: (formData: any) => void;

  errorMessage?: string;

  addButton?: () => JSX.Element | null;
}

export function DataDialog({
  show,
  onSubmit,
  onHide,
  title,
  formData: propsFormData,
  inputTypes,
  onFormChange,
  errorMessage,
  addButton,
}: IDataDialogProps) {
  const [formData, setFormData] = useState<any>(propsFormData);

  async function internalSubmit() {
    if (onSubmit) {
      onSubmit(formData);
    }
  }

  async function internalHide() {
    if (onHide) {
      onHide();
    }
  }

  function internalFormChange(data: any) {
    setFormData(data);
    if (onFormChange) {
      onFormChange(data);
    }
  }

  return (
    <>
      <Modal
        show={show}
        onHide={onHide}
        size="lg"
        aria-labelledby="contained-modal-title-vcenter"
        backdrop="static"
        centered
      >
        <Modal.Header closeButton>
          <Modal.Title id="contained-modal-title-vcenter">
            {title ?? ""}
          </Modal.Title>
        </Modal.Header>

        <Modal.Body>
          <ErrorRender error={errorMessage} />

          <FormWrapper
            inputTypes={inputTypes}
            formData={formData}
            onFormChange={internalFormChange}
          />
        </Modal.Body>

        <Modal.Footer className="d-flex justify-content-between">
          <div>{addButton ? addButton() : null}</div>

          <div>
            <Button
              variant="primary fw-bold"
              onClick={() => internalSubmit()}
              className="me-2"
            >
              Confirm
            </Button>

            <Button variant="outline-secondary" onClick={() => internalHide()}>
              Close
            </Button>
          </div>
        </Modal.Footer>
      </Modal>
    </>
  );
}
