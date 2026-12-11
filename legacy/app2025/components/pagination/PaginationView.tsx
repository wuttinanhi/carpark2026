import { defaultStyles } from "@/styles/default.style";
import {
  PaginationOptions,
  PaginationResult,
} from "car-parking-reservation-library";
import React from "react";
import { ScrollView, View } from "react-native";
import { Button, Text } from "react-native-paper";
import Toast from "react-native-toast-message";

interface PaginationViewProps<T> {
  defaultPaginationOptions: PaginationOptions;
  fetchFn: (opts: PaginationOptions) => Promise<PaginationResult<T>>;
  renderRowFn: (v: T) => React.ReactNode;
}

export interface PaginationViewRefHandle {
  refresh: () => void;
  getCurrentPage: () => number;
}

function InnerPaginationView<T>(
  props: PaginationViewProps<T>,
  ref: React.Ref<PaginationViewRefHandle>
) {
  const [data, setData] = React.useState<T[]>([]);

  const [paginationOptions, setPaginationOptions] = React.useState(
    props.defaultPaginationOptions
  );

  const [hideLoadButton, setHideLoadButton] = React.useState(false);
  const [loading, setLoading] = React.useState(false);

  async function loadData(
    opts: PaginationOptions,
    mode: "append" | "replace" = "append"
  ) {
    console.log("PaginationViewProps loadData page", opts.page);

    setPaginationOptions(opts);

    try {
      setLoading(true);

      const result = await props.fetchFn(opts);

      console.log("PaginationViewProps result.data.length", result.data.length);

      if (result.data.length <= 0 && opts.page >= 2) {
        setHideLoadButton(true);
      }

      if (mode === "replace") {
        setData(result.data);
      } else {
        setData((v) => [...v, ...result.data]);
      }
    } catch (err) {
      const error = err as Error;

      console.log("PaginationView loadData error", error.name, error.message);

      Toast.show({
        type: "error",
        text1: error.message,
        position: "top",
      });
    } finally {
      setLoading(false);
    }
  }

  async function onLoadMorePress() {
    const newPage = paginationOptions.page + 1;

    await loadData({ ...paginationOptions, page: newPage }, "append");
  }

  function renderRow() {
    return data.map((v) => props.renderRowFn(v));
  }

  function refreshData() {
    console.log("PaginationView refreshData");

    setHideLoadButton(false);
    const resetOptions = { ...props.defaultPaginationOptions, page: 1 };
    setPaginationOptions(resetOptions);
    loadData(resetOptions, "replace");
  }

  React.useImperativeHandle(ref, () => ({
    refresh: refreshData,
    getCurrentPage: () => paginationOptions.page,
  }));

  React.useEffect(() => {
    // initial load should replace, not append
    const initialOptions = { ...props.defaultPaginationOptions, page: 1 };
    loadData(initialOptions, "replace");

    return () => {
      setData([]);
      setPaginationOptions(props.defaultPaginationOptions);
      setHideLoadButton(false);
      setLoading(false);
    };
  }, []);

  return (
    <>
      <ScrollView>
        {renderRow()}

        {hideLoadButton ? (
          <View style={defaultStyles.mt10}>
            <Text variant="labelMedium" style={defaultStyles.textCenter}>
              No more data
            </Text>
          </View>
        ) : (
          <Button
            mode="contained"
            onPress={onLoadMorePress}
            disabled={loading}
            style={defaultStyles.mt10}
          >
            Load more
          </Button>
        )}
      </ScrollView>
    </>
  );
}

export const PaginationView = React.forwardRef(InnerPaginationView) as <T>(
  p: PaginationViewProps<T> & { ref?: React.Ref<PaginationViewRefHandle> }
) => React.ReactElement;

// export { PaginationView };
// export default PaginationView;
