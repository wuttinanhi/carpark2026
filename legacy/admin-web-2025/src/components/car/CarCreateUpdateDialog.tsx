import type {
  AdminCarAddDTO,
  AdminCarUpdateDTO,
  ICar,
  IParkingLot,
} from "car-parking-reservation-library";
import { useContext, useState } from "react";
import { ServiceContext } from "../services/service.context";
import { DataDialog } from "../wrapper/DataDialog";
import type { IInputType } from "../wrapper/FormWrapper";

export interface CarCreateUpdateDialogProps {
  mode: "CREATE" | "UPDATE";
  car?: ICar;
  show: boolean;
  onSubmit?: (newData: ICar) => void;
  onHide?: () => void;
  onDelete?: () => void;
}

export function CarCreateUpdateDialog({
  mode,
  car,
  onSubmit,
  show,
  onHide,
}: CarCreateUpdateDialogProps) {
  const serviceContext = useContext(ServiceContext);

  let defaultAddCar: ICar = {
    id: 0,
    license_plate: "",
    owner_id: 1,
    type: "",
    owner: {} as any,
  };

  const [formData, setFormData] = useState(
    mode === "CREATE" ? defaultAddCar : (car as ICar)
  );
  const [error, setError] = useState<any>(null);

  async function onFormSubmit(_data: IParkingLot) {
    try {
      if (mode === "CREATE") {
        const newAddData: AdminCarAddDTO = {
          license_plate: formData.license_plate,
          owner_id: formData.owner_id,
          type: formData.type,
        };

        const createdData = await serviceContext.carService.adminAddCar(
          newAddData
        );

        setError(null);

        if (onSubmit) {
          const newDataForOnSubmit = {
            ...car,
            ...createdData,
          };

          onSubmit(newDataForOnSubmit);
        }
      } else if (mode === "UPDATE") {
        const newUpdateData: AdminCarUpdateDTO = {
          id: formData.id,
          license_plate: formData.license_plate,
          owner_id: formData.owner_id,
          type: formData.type,
        };

        const updatedData = await serviceContext.carService.adminUpdateCar(
          newUpdateData
        );

        setError(null);

        if (onSubmit) {
          const newDataForOnSubmit: ICar = {
            ...car,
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
        title={mode === "CREATE" ? "Create Car" : "Update Car"}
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
        // addButton={() => {
        //   if (!car) return null;

        //   return <CarDeleteButton car={car} afterDelete={onDelete} />;
        // }}
      ></DataDialog>
    </>
  );
}

const inputTypes: IInputType[] = [
  {
    header: "Owner ID",
    type: "number",
    apiField: "owner_id",
    required: true,
    placeholder: "Owner ID",
  },
  {
    header: "License Plate",
    type: "text",
    apiField: "license_plate",
    required: true,
    placeholder: "License Plate",
  },
  {
    header: "Type",
    type: "text",
    apiField: "type",
    required: true,
    placeholder: "Type",
  },
];
