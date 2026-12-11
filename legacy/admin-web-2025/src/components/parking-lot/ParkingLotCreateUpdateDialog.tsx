import type {
  AdminParkingLotAddDTO,
  AdminParkingLotUpdateDTO,
  IParkingLot,
} from "car-parking-reservation-library";
import { useContext, useState } from "react";
import { ServiceContext } from "../services/service.context";
import { DataDialog } from "../wrapper/DataDialog";
import type { IInputType } from "../wrapper/FormWrapper";
import { ParkingLotDeleteButton } from "./ParkingLotDeleteButton";

export interface ParkingLotCreateUpdateDialogProps {
  mode: "CREATE" | "UPDATE";
  parkingLot?: IParkingLot;
  show: boolean;
  onSubmit?: (parkingLot: IParkingLot) => void;
  onHide?: () => void;
  onDelete?: () => void;
}

export function ParkingLotCreateUpdateDialog({
  mode,
  parkingLot,
  show,
  onSubmit,
  onHide,
  onDelete,
}: ParkingLotCreateUpdateDialogProps) {
  const serviceContext = useContext(ServiceContext);

  let defaultFormData: IParkingLot = {
    id: 0,
    available: true,
    location: "",
    open_status: true,
    car: null,
    reservation: null,
    user: null,
  };

  const [formData, setFormData] = useState(
    mode === "CREATE" ? defaultFormData : parkingLot
  );

  const [error, setError] = useState<any>(null);

  async function onFormSubmit(newData: IParkingLot) {
    try {
      if (mode === "CREATE") {
        const newAddData: AdminParkingLotAddDTO = {
          location: newData.location,
          open_status: newData.open_status,
        };

        const createdData = await serviceContext.parkingLotService.adminAdd(
          newAddData
        );

        setError(null);

        if (onSubmit) {
          const newDataForOnSubmit: IParkingLot = {
            ...parkingLot,
            ...createdData,
          };

          onSubmit(newDataForOnSubmit);
        }
      } else if (mode === "UPDATE") {
        const newUpdateData: AdminParkingLotUpdateDTO = {
          id: newData.id,
          location: newData.location,
          open_status: newData.open_status,
        };

        const updatedData = await serviceContext.parkingLotService.adminUpdate(
          newUpdateData
        );

        setError(null);

        if (onSubmit) {
          const newDataForOnSubmit = {
            ...parkingLot,
            ...updatedData,
          };

          onSubmit(newDataForOnSubmit);
        }
      }

      if (onHide) {
        onHide();
      }
    } catch (err) {
      setError(err);
    }
  }

  return (
    <>
      <DataDialog
        title={mode === "CREATE" ? "Create Parking Lot" : "Update Parking Lot"}
        inputTypes={inputTypes}
        show={show}
        formData={formData}
        onHide={() => {
          if (onHide) {
            onHide();
          }
        }}
        onFormChange={(data) => setFormData(data)}
        onSubmit={onFormSubmit}
        errorMessage={error}
        addButton={() => {
          if (!parkingLot) return null;

          return (
            <ParkingLotDeleteButton
              parkingLot={parkingLot}
              afterDelete={onDelete}
            />
          );
        }}
      ></DataDialog>
    </>
  );
}

const inputTypes: IInputType[] = [
  {
    header: "Location",
    type: "text",
    apiField: "location",
    required: true,
    placeholder: "Location",
  },
  {
    header: "Open Status",
    type: "checkbox",
    apiField: "open_status",
    required: true,
    placeholder: "Open Status",
  },
];
