import type { IInvoice, IPaymentResult } from "car-parking-reservation-library";
import { useContext, useState } from "react";
import { ServiceContext } from "../services/service.context";
import { SearchTable } from "../wrapper/SearchTable";
import { UpdateInvoiceDialog } from "./UpdateInvoiceDialog";

interface PaymentTableRowProps {
  item: IPaymentResult;
}

function PaymentTableRow({ item }: PaymentTableRowProps) {
  const [invoice, setInvoice] = useState(item.invoice);

  function onChange(data: IInvoice) {
    setInvoice((old) => ({ ...old, ...data }));
  }

  return (
    <tr>
      <td>{invoice.id}</td>
      <td>
        {item.user.firstname} {item.user.lastname}
      </td>
      <td>{new Date(item.invoice.create_date).toLocaleString()}</td>
      <td>{invoice.charge_amount}</td>
      <td>{invoice.status}</td>
      <td>{invoice.description}</td>
      <td>
        <UpdateInvoiceDialog invoice={invoice} onChange={onChange} />
      </td>
    </tr>
  );
}

export function PaymentTable() {
  const serviceContext = useContext(ServiceContext);

  return (
    <SearchTable
      fetcher={(opts) => {
        const service = serviceContext.paymentService;
        return service.adminPagination(opts);
      }}
      renderRow={(item, index) => <PaymentTableRow key={index} item={item} />}
      headers={[
        "ID",
        "User",
        "Create Date",
        "Charge Amount",
        "Status",
        "Description",
        "Action",
      ]}
    ></SearchTable>
  );
}
