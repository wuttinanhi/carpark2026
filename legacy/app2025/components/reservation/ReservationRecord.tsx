import { ServiceContext } from "@/contexts/service.context";
import { IReservationRecord } from "car-parking-reservation-library";
import { useRouter } from "expo-router";
import React, { useContext, useState } from "react";
import { Avatar, Button, Card, Text } from "react-native-paper";
import Toast from "react-native-toast-message";
import { defaultStyles } from "../../styles/default.style";
import { DifferenceHourBetweenDates, fromStringToDate } from "../../utils/date";

export interface IReservationCardProps {
  data: IReservationRecord;
  reloadHandler?: () => void;
}

export const ReservationRecord = ({
  data,
  reloadHandler,
}: IReservationCardProps) => {
  const serviceContext = useContext(ServiceContext);
  const [disableReservationButton, setDisableReservationButton] = useState(
    data.reservation.end_time ? true : false
  );

  const router = useRouter();

  async function onReservationEndPress() {
    const result = await serviceContext.reservationService.endReservation(
      data.reservation.id
    );

    console.log("EndReservation result", result);

    Toast.show({
      type: "success",
      text1: "Reservation ended",
      text2: `Invoice #${result.invoice.id} created`,
      position: "top",
    });

    setDisableReservationButton(true);

    if (reloadHandler) {
      reloadHandler();
    }

    if (result.invoice.charge_amount > 0) {
      router.navigate(`/invoice/checkout/${result.invoice.id}`);
    }
  }

  function renderTextElapseTime() {
    const start = fromStringToDate(data.reservation.start_time);

    let end;
    if (data.reservation.end_time) {
      end = fromStringToDate(data.reservation.end_time);
    } else {
      // end = now date
      end = new Date();
    }

    const diff = DifferenceHourBetweenDates(start, end);
    return `Parked ${diff} ${diff > 1 ? "hours" : "hour"}`;
  }

  function renderEndReservationButton() {
    return (
      <Button
        mode="contained"
        disabled={disableReservationButton || data.reservation.end_time != null}
        onPress={onReservationEndPress}
      >
        End Reservation
      </Button>
    );
  }

  return (
    <Card style={defaultStyles.mt05}>
      <Card.Title
        title={`     #${data.reservation.id} ${data.car.type} (${data.car.license_plate})`}
        subtitle={`     ${data.parking_lot.location}`}
        left={() => <Avatar.Icon icon="ticket" size={40} />}
        titleVariant="titleMedium"
      />

      <Card>
        <Card.Actions>
          <Text>{renderTextElapseTime()}</Text>

          {renderEndReservationButton()}
        </Card.Actions>
      </Card>
    </Card>
  );
};
