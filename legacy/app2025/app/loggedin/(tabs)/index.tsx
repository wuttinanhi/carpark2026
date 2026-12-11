import { HeaderBanner } from "@/components/commons/HeaderBanner";
import { PaginationView } from "@/components/pagination/PaginationView";
import { ReservationRecord } from "@/components/reservation/ReservationRecord";
import { ServiceContext } from "@/contexts/service.context";
import { defaultStyles } from "@/styles/default.style";
import { useRouter } from "expo-router";
import React from "react";
import { ScrollView, View } from "react-native";
import { Button } from "react-native-paper";

export default function IndexReservationScreen() {
  const serviceContext = React.useContext(ServiceContext);

  const router = useRouter();

  // const [reservationData, setReservationData] = React.useState<
  //   IReservationRecord[]
  // >([]);
  // const [page, setPage] = React.useState(1);
  // const [hideLoadButton, setHideLoadButton] = React.useState(false);
  // const [loading, setLoading] = React.useState(false);

  // async function loadData(loadPage: number) {
  //   // console.log("loadData currentPage", currentPage);
  //   try {
  //     setPage(loadPage);

  //     const result = await serviceContext.reservationService.listReservation({
  //       page: loadPage,
  //       limit: 10,
  //       order_by: "id",
  //       sort_by: "DESC",
  //     });

  //     // console.log("result.data.length", result.data.length);

  //     if (result.data.length === 0 || result.data.length < 10) {
  //       setHideLoadButton(true);
  //     }

  //     setReservationData((v) => [...v, ...result.data]);
  //   } catch (err) {
  //     const error = err as Error;

  //     console.log(
  //       "ReservationScreen loadData error",
  //       error.name,
  //       error.message
  //     );

  //     Toast.show({
  //       type: "error",
  //       text1: error.message,
  //       position: "top",
  //     });
  //   }
  // }

  // async function onLoadMorePress() {
  //   setLoading(true);
  //   try {
  //     const newPage = page + 1;
  //     setPage(newPage);
  //     await loadData(newPage);
  //   } catch (error) {
  //   } finally {
  //     setLoading(false);
  //   }
  // }

  // async function refreshData() {
  //   const newPage = 1;
  //   setPage(newPage);
  //   await loadData(newPage);
  //   // setHideLoadButton(false);
  // }

  // function renderReservationData() {
  //   return reservationData.map((v, i) => (
  //     <ReservationRecord key={i} data={v} reloadHandler={refreshData} />
  //   ));
  // }

  function goToCreateReservationPage() {
    router.navigate("/reservation/create");
  }

  React.useEffect(() => {
    // onLoadMorePress();

    // refreshData();

    // const reloadInterval = setInterval(() => {
    //   reloadData();
    // }, 5000);

    return () => {
      // setReservationData([]);
      // setPage(1);
      // setHideLoadButton(false);
      // setLoading(false);
      // clearInterval(reloadInterval);

      console.log("IndexReservationScreen Unmount");
    };
  }, []);

  // if (!reservationData) {
  //   return null;
  // }

  return (
    <>
      <View style={defaultStyles.main}>
        <HeaderBanner headerText="Reservation" />

        <Button
          mode="contained"
          style={defaultStyles.mb05}
          onPress={goToCreateReservationPage}
        >
          Create Reservation
        </Button>

        <PaginationView
          defaultPaginationOptions={{
            page: 1,
            limit: 10,
            order_by: "id",
            sort_by: "DESC",
          }}
          fetchFn={(opts) =>
            serviceContext.reservationService.listReservation(opts)
          }
          renderRowFn={(v) => {
            return (
              <ReservationRecord
                key={v.reservation.id}
                data={v}
                // reloadHandler={refreshData}
              />
            );
          }}
        />

        <ScrollView>
          {/* {renderReservationData()} */}

          {/* {hideLoadButton ? (
            <>
              <View style={defaultStyles.mt10}>
                <Text variant="labelMedium" style={defaultStyles.textCenter}>
                  No more data
                </Text>
              </View>
            </>
          ) : (
            <Button
              mode="contained"
              onPress={onLoadMorePress}
              disabled={loading}
              style={defaultStyles.mt10}
            >
              Load more
            </Button>
          )} */}
        </ScrollView>
      </View>
    </>
  );
}
