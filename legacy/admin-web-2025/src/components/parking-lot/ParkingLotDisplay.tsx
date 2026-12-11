import { useContext, useEffect, useState } from "react";
import { ServiceContext } from "../services/service.context";
import { ErrorRender } from "../wrapper/ErrorRender";
import { ParkingLotRecordCard } from "./ParkingLotRecordCard";

export function ParkingLotDisplay() {
  const serviceContext = useContext(ServiceContext);

  const [data, setData] = useState<any>();
  const [error, setError] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        console.log("ParkingLotDisplay loadData");

        const result =
          await serviceContext.parkingLotService.adminGetAvailable();

        // console.log("ParkingLotDisplay loadData", result);

        setData(result);
        setLoading(false);
      } catch (err) {
        console.error("Error loading data:", err);
        setError(err);
        setLoading(false);
      }
    }

    loadData();
  }, []);

  if (loading) return <p>Data Loading...</p>;

  if (!data) return <p>No data available</p>;

  function renderData() {
    return data.map((item: any, index: number) => {
      return <ParkingLotRecordCard data={item} key={index} />;
    });
  }

  return (
    <>
      <ErrorRender error={error} />

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 10,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        {renderData()}
      </div>
    </>
  );
}
