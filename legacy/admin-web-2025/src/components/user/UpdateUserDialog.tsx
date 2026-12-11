import { useContext, useState } from "react";
import { Button } from "react-bootstrap";

import type { IUserFull } from "car-parking-reservation-library";
import { ServiceContext } from "../services/service.context";
import { DataDialog } from "../wrapper/DataDialog";
import type { IInputType } from "../wrapper/FormWrapper";

export interface UpdateUserDialogProps {
  user: IUserFull;
  onChange?: (user: IUserFull) => void;
}

export function UpdateUserDialog({ user, onChange }: UpdateUserDialogProps) {
  const serviceContext = useContext(ServiceContext);

  const [formData, setFormData] = useState(user);
  const [error, setError] = useState<any>(null);
  const [showUpdateDialog, setShowUpdateDialog] = useState(false);

  async function onSubmit(data: IUserFull) {
    try {
      const updateData: any = {
        // id: user.id,
        firstname: data.firstname,
        lastname: data.lastname,
        citizen_id: data.citizen_id,
        phone_number: data.phone_number,
      };

      setError(null);

      const result = await serviceContext.userService.adminUpdate(
        user.id,
        updateData
      );

      console.log("update user result", result);

      if (onChange) {
        onChange({
          ...user,
          ...updateData,
        });
      }

      setShowUpdateDialog(false);
    } catch (err) {
      setError(err);
    }
  }

  return (
    <>
      <Button variant="primary" onClick={() => setShowUpdateDialog(true)}>
        Update
      </Button>

      <DataDialog
        title="Update User"
        inputTypes={inputTypes}
        show={showUpdateDialog}
        formData={formData}
        onHide={() => setShowUpdateDialog(false)}
        onFormChange={(data) => setFormData(data)}
        onSubmit={onSubmit}
        errorMessage={error}
      ></DataDialog>
    </>
  );
}

const inputTypes: IInputType[] = [
  {
    apiField: "firstname",
    header: "Firstname",
    placeholder: "Firstname",
    type: "text",
    required: true,
  },
  {
    apiField: "lastname",
    header: "Lastname",
    placeholder: "Lastname",
    type: "text",
    required: true,
  },
  {
    apiField: "phone_number",
    header: "Phone Number",
    placeholder: "Phone Number",
    type: "text",
    required: true,
  },
  {
    apiField: "citizen_id",
    header: "Citizen ID",
    placeholder: "Citizen ID",
    type: "text",
    required: true,
  },
];
