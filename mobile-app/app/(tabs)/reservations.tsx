import {
  extractApiErrorMessage,
  formatThb,
  SortDirection,
  type ReservationRecord,
} from "@carpark/shared";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";
import { ActivityIndicator, Button, FAB, Text } from "react-native-paper";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { ReservationCard } from "@/components/ReservationCard";
import { ScreenHeader } from "@/components/ScreenHeader";
import { useServices } from "@/contexts/ServiceContext";
import { SnackbarVariant } from "@/enums/snackbar-variant.enum";

const PAGE_LIMIT = 10;

/**
 * Paginated reservation list screen for the signed-in driver.
 */
export default function ReservationsScreen() {
  const router = useRouter();
  const { services, showSnackbar } = useServices();

  const [records, setRecords] = useState<ReservationRecord[]>([]);
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [endingId, setEndingId] = useState<number | null>(null);
  const [confirmEndId, setConfirmEndId] = useState<number | null>(null);

  const loadPage = useCallback(
    async (targetPage: number, append: boolean) => {
      try {
        const result = await services.reservations.listMine({
          page: targetPage,
          limit: PAGE_LIMIT,
          order_by: "id",
          sort_by: SortDirection.DESC,
        });
        setPage(result.current_page);
        setTotalPages(Math.max(1, result.total_page));
        setRecords((prev) =>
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
        await loadPage(1, false);
        if (active) {
          setLoading(false);
        }
      }
      void initialFetch();
      return () => {
        active = false;
      };
    }, [loadPage]),
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadPage(1, false);
    setRefreshing(false);
  };

  const handleLoadMore = async () => {
    if (loadingMore || page >= totalPages) {
      return;
    }
    setLoadingMore(true);
    await loadPage(page + 1, true);
    setLoadingMore(false);
  };

  const handleConfirmEnd = async () => {
    if (confirmEndId === null) {
      return;
    }

    const targetId = confirmEndId;
    setEndingId(targetId);

    try {
      const response = await services.reservations.end(targetId);
      const formattedAmount = formatThb(response.invoice.charge_amount);
      showSnackbar(
        `Reservation ended. Invoice #${response.invoice.id}: ${formattedAmount} (${response.invoice.status})`,
        SnackbarVariant.SUCCESS,
      );
      setConfirmEndId(null);
      await loadPage(1, false);
    } catch (err) {
      showSnackbar(extractApiErrorMessage(err), SnackbarVariant.ERROR);
    } finally {
      setEndingId(null);
    }
  };

  return (
    <View style={styles.container}>
      <ScreenHeader title="Reservations" />

      {loading && records.length === 0 ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" />
        </View>
      ) : (
        <FlatList
          data={records}
          keyExtractor={(item) => String(item.reservation.id)}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void handleRefresh()}
            />
          }
          renderItem={({ item }) => (
            <ReservationCard
              record={item}
              endingId={endingId}
              onEndReservation={(id) => setConfirmEndId(id)}
            />
          )}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text variant="titleMedium">No reservations yet</Text>
              <Text variant="bodyMedium" style={styles.emptySubtitle}>
                Tap the + button to reserve an available parking lot.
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

      <FAB
        icon="plus"
        label="Reserve"
        style={styles.fab}
        onPress={() => router.push("/reservation/create")}
      />

      <ConfirmDialog
        visible={confirmEndId !== null}
        title="End Reservation"
        message={
          confirmEndId !== null
            ? `End reservation #${confirmEndId} and generate the parking invoice?`
            : ""
        }
        confirmLabel="End Reservation"
        loading={endingId !== null}
        onConfirm={() => void handleConfirmEnd()}
        onCancel={() => setConfirmEndId(null)}
      />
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
    paddingBottom: 96,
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
  fab: {
    position: "absolute",
    right: 16,
    bottom: 16,
  },
});
