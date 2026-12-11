import { HeaderBanner } from "@/components/commons/HeaderBanner";
import {
  PaginationView,
  PaginationViewRefHandle,
} from "@/components/pagination/PaginationView";
import { ServiceContext } from "@/contexts/service.context";
import { defaultStyles } from "@/styles/default.style";
import { useFocusEffect } from "expo-router";
import React from "react";
import { View } from "react-native";
import { InvoiceCard } from "../../../components/payment/InvoiceCard";

export default function InvoiceScreen() {
  const serviceContext = React.useContext(ServiceContext);

  // const router = useRouter();
  const paginationRef = React.useRef<PaginationViewRefHandle>(null);

  // const [invoiceList, setInvoiceList] = React.useState<InvoiceWithUser[]>([]);

  // async function fetchPaymentInvoice() {
  //   const list = await serviceContext.paymentService.listInvoice({
  //     page: 1,
  //     limit: 100,
  //     order_by: "id",
  //     sort_by: "DESC",
  //   });

  //   console.log("fetchPaymentInvoice");
  //   list.data.forEach((v) => {
  //     console.log(v);
  //   });
  //   console.log("fetchPaymentInvoice end");

  //   setInvoiceList(list.data);
  // }

  // function renderInvoiceCard(list: InvoiceWithUser[]) {
  //   const result = [];
  //   for (const record of list) {
  //     result.push(
  //       <InvoiceCard invoice={record.invoice} key={record.invoice.id} />
  //     );
  //   }
  //   return result;
  // }

  React.useEffect(() => {}, []);

  useFocusEffect(() => {
    console.log("InvoiceScreen Focus");
    paginationRef.current?.refresh();

    const intervalHandler = setInterval(() => {
      // Refresh Pagination View if page == 1
      if (
        paginationRef.current &&
        paginationRef.current?.getCurrentPage() <= 1
      ) {
        paginationRef.current?.refresh();
      }
    }, 5000);

    return () => {
      console.log("InvoiceScreen UnFocus");
      clearInterval(intervalHandler);
    };
  });

  return (
    <>
      <View style={defaultStyles.main}>
        <HeaderBanner headerText="Invoice" />

        {/* <ScrollView style={defaultStyles.main}>

        <View style={defaultStyles.mt05}>{renderInvoiceCard(invoiceList)}</View>
      </ScrollView> */}

        <PaginationView
          ref={paginationRef}
          defaultPaginationOptions={{
            page: 1,
            limit: 10,
            order_by: "id",
            sort_by: "DESC",
          }}
          fetchFn={(opts) => serviceContext.paymentService.listInvoice(opts)}
          renderRowFn={(v) => (
            <InvoiceCard invoice={v.invoice} key={v.invoice.id} />
          )}
        />
      </View>
    </>
  );
}
