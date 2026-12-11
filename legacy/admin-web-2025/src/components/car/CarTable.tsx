import type { ICar } from "car-parking-reservation-library";
import { useContext } from "react";
import { ServiceContext } from "../services/service.context";
import { SearchTable } from "../wrapper/SearchTable";
import { CarTableRow } from "./CarTableRow";

export function CarTable() {
  const serviceContext = useContext(ServiceContext);

  return (
    <SearchTable
      fetcher={(opts) => {
        const carService = serviceContext.carService;
        return carService.adminPaginationCar(opts);
      }}
      renderRow={(item) => {
        const car = item as ICar;

        return <CarTableRow car={car} key={car.id} />;
      }}
      headers={["ID", "License Plate", "Type", "User", "Action"]}
    ></SearchTable>
  );
}
