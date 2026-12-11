import {
  extractApiErrorMessage,
  SortDirection,
  type InvoiceWithUser,
} from "@carpark/shared";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";
import { ActivityIndicator, Button, Text } from "react-native-paper";
import { InvoiceCard } from "@/components/InvoiceCard";
import { ScreenHeader } from "@/components/ScreenHeader";
import { useServices } from "@/contexts/ServiceContext";
import { SnackbarVariant } from "@/enums/snackbar-variant.enum";

const PAGE_LIMIT = 10;

/**
 * Paginated invoice list screen allowing drivers to review charges and pay unpaid invoices.
 */
export default function InvoicesScreen() {
  const router = useRouter();
  const { services, showSnackbar } = useServices();

  const [invoices, setInvoices] = useState<InvoiceWithUser[]>([]);
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);

  const loadInvoices = useCallback(
    async (targetPage: number, append: boolean) => {
      try {
        const result = await services.payments.listMyInvoices({
          page: targetPage,
          limit: PAGE_LIMIT,
          order_by: "id",
          sort_by: SortDirection.DESC,
        });
        setPage(result.current_page);
        setTotalPages(Math.max(1, result.total_page));
        setInvoices((prev) =>
          append ? [...prev, ...result.data] : result.data,
        );
      } catch (err) {
        showSnackbar(extractApiErrorMessage(err), SnackbarVariant.ERROR);
      }
    },
    [services, showSnackbar],
  );

  useFocusEffect(
    useCallback(() => {
      let active = true;
      async function initialFetch() {
        setLoading(true);
        await loadInvoices(1, false);
        if (active) {
          setLoading(false);
        }
      }
      void initialFetch();
      return () => {
        active = false;
      };
    }, [loadInvoices]),
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadInvoices(1, false);
    setRefreshing(false);
  };

  const handleLoadMore = async () => {
    if (loadingMore || page >= totalPages) {
      return;
    }
    setLoadingMore(true);
    await loadInvoices(page + 1, true);
    setLoadingMore(false);
  };

  const handlePayPress = (invoiceId: number) => {
    router.push({
      pathname: "/invoice/checkout/[id]",
      params: { id: String(invoiceId) },
    });
  };

  return (
    <View style={styles.container}>
      <ScreenHeader title="Invoices" />

      {loading && invoices.length === 0 ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" />
        </View>
      ) : (
        <FlatList
          data={invoices}
          keyExtractor={(item) => String(item.invoice.id)}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void handleRefresh()}
            />
          }
          renderItem={({ item }) => (
            <InvoiceCard record={item} onPayPress={handlePayPress} />
          )}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text variant="titleMedium">No invoices yet</Text>
              <Text variant="bodyMedium" style={styles.emptySubtitle}>
                Invoices appear automatically when a parking reservation ends.
              </Text>
            </View>
          }
          ListFooterComponent={
            page < totalPages ? (
              <Button
                mode="outlined"
                onPress={() => void handleLoadMore()}
                loading={loadingMore}
                disabled={loadingMore}
                style={styles.loadMoreButton}
              >
                Load More
              </Button>
            ) : null
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7FA",
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  listContent: {
    padding: 16,
    paddingBottom: 32,
    gap: 12,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 48,
    gap: 8,
  },
  emptySubtitle: {
    opacity: 0.7,
    textAlign: "center",
  },
  loadMoreButton: {
    marginTop: 8,
  },
});
