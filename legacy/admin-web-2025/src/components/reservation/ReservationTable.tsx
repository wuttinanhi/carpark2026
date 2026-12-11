import { type IReservationRecord } from "car-parking-reservation-library";
import { useContext, useState } from "react";
import { ServiceContext } from "../services/service.context";
import { SearchTable } from "../wrapper/SearchTable";
import { EndReservationButton } from "./EndReservationButton";

interface ReservationTableRowProps {
  item: IReservationRecord;
}

function ReservationTableRow({ item }: ReservationTableRowProps) {
  const [endDate, setEndDate] = useState<string>(item.reservation.end_time);

  return (
    <tr>
      <td>{item.reservation.id}</td>
      <td>
        {item.user.firstname} {item.user.lastname}
      </td>
      <td>{item.parking_lot.location}</td>
      <td>{item.car.type}</td>
      <td>{item.car.license_plate}</td>
      <td>{new Date(item.reservation.start_time).toLocaleString()}</td>
      <td>{endDate ? new Date(endDate).toLocaleString() : "NOW"}</td>
      <td>
        <EndReservationButton
          reservation={item.reservation}
          afterEnd={() => setEndDate(new Date().toISOString())}
        />
      </td>
    </tr>
  );
}

export function ReservationTable() {
  const serviceContext = useContext(ServiceContext);

  return (
    <SearchTable
      fetcher={(opts) => {
        const service = serviceContext.reservationService;
        return service.adminPagination(opts);
      }}
      renderRow={(item, index) => (
        <ReservationTableRow key={index} item={item}></ReservationTableRow>
      )}
      headers={[
        "ID",
        "User",
        "Parking Lot",
        "Car Type",
        "License Plate",
        "Start Time",
        "End Time",
        "Action",
      ]}
    ></SearchTable>
  );
}
