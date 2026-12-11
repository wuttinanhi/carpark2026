import type { IInvoice, IUpdateInvoice } from "car-parking-reservation-library";
import { FetchError } from "car-parking-reservation-library";
import { useContext, useState } from "react";
import { Button } from "react-bootstrap";
import { ServiceContext } from "../services/service.context";
import { DataDialog } from "../wrapper/DataDialog";
import type { IInputType } from "../wrapper/FormWrapper";

export interface UpdateInvoiceDialogProps {
  invoice: IInvoice;
  onChange?: (invoice: IInvoice) => void;
}

export function UpdateInvoiceDialog({
  invoice,
  onChange,
}: UpdateInvoiceDialogProps) {
  const serviceContext = useContext(ServiceContext);

  const [formData, setFormData] = useState(invoice);
  const [error, setError] = useState<any>(null);
  const [showUpdateDialog, setShowUpdateDialog] = useState(false);

  // function changeDataPrefix(data: any, add: boolean) {
  //   const newObj: any = {};
  //   // loop object key
  //   for (const key in data) {
  //     // add prefix
  //     if (add) {
  //       newObj[`invoice_${key}`] = data[key];
  //     } else {
  //       // remove prefix
  //       newObj[key.replace("invoice_", "")] = data[key];
  //     }
  //   }
  //   return newObj;
  // }

  async function onSubmit(data: IInvoice) {
    try {
      const updateData: IUpdateInvoice = {
        id: invoice.id,
        charge_amount: data.charge_amount,
        description: data.description,
        status: data.status,
      };

      // const newData = removeUnknownFields(data);
      const result = await serviceContext.paymentService.adminUpdateInvoice(
        updateData
      );

      console.log("update result", result);

      setShowUpdateDialog(false);
      setError(null);

      if (onChange) {
        onChange({
          ...invoice,
          ...updateData,
        });
      }
    } catch (err) {
      if (err instanceof FetchError) {
        setError(err);
      }
    }
  }

  return (
    <>
      <Button variant="primary" onClick={() => setShowUpdateDialog(true)}>
        Update
      </Button>

      <DataDialog
        title="Update Invoice"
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
    apiField: "charge_amount",
    header: "Charge Amount",
    placeholder: "Charge Amount",
    type: "number",
    required: true,
  },

  {
    apiField: "description",
    header: "Description",
    placeholder: "Description",
    type: "textarea",
    required: true,
  },

  {
    apiField: "status",
    header: "Status",
    placeholder: "Status",
    type: "select",
    required: true,
    options: [
      { value: "UNPAID", label: "UNPAID" },
      { value: "PAID", label: "PAID" },
      { value: "CANCELED", label: "CANCELED" },
      { value: "REFUNDED", label: "REFUNDED" },
    ],
  },
];
