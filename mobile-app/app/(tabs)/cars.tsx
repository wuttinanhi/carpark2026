import {
  extractApiErrorMessage,
  SortDirection,
  type Car,
} from "@carpark/shared";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";
import {
  ActivityIndicator,
  Button,
  Card,
  Divider,
  FAB,
  Searchbar,
  Text,
} from "react-native-paper";
import { CarCard } from "@/components/CarCard";
import { CarFormDialog } from "@/components/CarFormDialog";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { ScreenHeader } from "@/components/ScreenHeader";
import { useServices } from "@/contexts/ServiceContext";
import { CarFormMode } from "@/enums/car-form-mode.enum";
import { SnackbarVariant } from "@/enums/snackbar-variant.enum";

const PAGE_LIMIT = 10;

/**
 * Driver vehicle management and license-plate owner lookup screen.
 */
export default function CarsScreen() {
  const router = useRouter();
  const { services, showSnackbar } = useServices();

  const [cars, setCars] = useState<Car[]>([]);
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);

  const [formVisible, setFormVisible] = useState<boolean>(false);
  const [formMode, setFormMode] = useState<CarFormMode>(CarFormMode.ADD);
  const [editingCar, setEditingCar] = useState<Car | null>(null);
  const [deletingCar, setDeletingCar] = useState<Car | null>(null);
  const [deleting, setDeleting] = useState<boolean>(false);

  const [plateQuery, setPlateQuery] = useState<string>("");
  const [searchingPlate, setSearchingPlate] = useState<boolean>(false);
  const [lookupResult, setLookupResult] = useState<Car | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);

  const loadCars = useCallback(
    async (targetPage: number, append: boolean) => {
      try {
        const result = await services.cars.listMine({
          page: targetPage,
          limit: PAGE_LIMIT,
          order_by: "id",
          sort_by: SortDirection.ASC,
        });
        setPage(result.current_page);
        setTotalPages(Math.max(1, result.total_page));
        setCars((prev) => (append ? [...prev, ...result.data] : result.data));
      } catch (err) {
        showSnackbar(extractApiErrorMessage(err), SnackbarVariant.ERROR);
      }
    },
    [services, showSnackbar],
  );

  useFocusEffect(
    useCallback(() => {
      let active = true;
      async function initialLoad() {
        setLoading(true);
        await loadCars(1, false);
        if (active) {
          setLoading(false);
        }
      }
      void initialLoad();
      return () => {
        active = false;
      };
    }, [loadCars]),
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadCars(1, false);
    setRefreshing(false);
  };

  const handleLoadMore = async () => {
    if (loadingMore || page >= totalPages) {
      return;
    }
    setLoadingMore(true);
    await loadCars(page + 1, true);
    setLoadingMore(false);
  };

  const handleOpenAdd = () => {
    setFormMode(CarFormMode.ADD);
    setEditingCar(null);
    setFormVisible(true);
  };

  const handleOpenEdit = (car: Car) => {
    setFormMode(CarFormMode.EDIT);
    setEditingCar(car);
    setFormVisible(true);
  };

  const handleConfirmDelete = async () => {
    if (!deletingCar) {
      return;
    }
    setDeleting(true);
    try {
      await services.cars.remove(deletingCar.id);
      showSnackbar("Vehicle removed", SnackbarVariant.SUCCESS);
      setDeletingCar(null);
      await loadCars(1, false);
    } catch (err) {
      showSnackbar(extractApiErrorMessage(err), SnackbarVariant.ERROR);
    } finally {
      setDeleting(false);
    }
  };

  const handleSearchPlate = async () => {
    const trimmed = plateQuery.trim();
    if (!trimmed) {
      setLookupResult(null);
      setLookupError(null);
      return;
    }

    setSearchingPlate(true);
    setLookupError(null);
    setLookupResult(null);

    try {
      const found = await services.cars.searchByLicensePlate(trimmed);
      setLookupResult(found);
    } catch (err) {
      setLookupError(extractApiErrorMessage(err, "Vehicle not found."));
    } finally {
      setSearchingPlate(false);
    }
  };

  const handleClearSearch = () => {
    setPlateQuery("");
    setLookupResult(null);
    setLookupError(null);
  };

  return (
    <View style={styles.container}>
      <ScreenHeader title="Cars" />

      <FlatList
        data={cars}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void handleRefresh()}
          />
        }
        ListHeaderComponent={
          <View style={styles.headerSection}>
            <Card mode="outlined" style={styles.searchCard}>
              <Card.Content style={styles.searchContent}>
                <Text variant="titleSmall">License Plate Lookup</Text>
                <Searchbar
                  placeholder="Search license plate..."
                  value={plateQuery}
                  onChangeText={setPlateQuery}
                  onSubmitEditing={() => void handleSearchPlate()}
                  onClearIconPress={handleClearSearch}
                  loading={searchingPlate}
                />
                <Button
                  mode="contained-tonal"
                  onPress={() => void handleSearchPlate()}
                  loading={searchingPlate}
                  disabled={searchingPlate || !plateQuery.trim()}
                >
                  Search Plate
                </Button>

                {lookupError ? (
                  <Text variant="bodySmall" style={styles.errorText}>
                    {lookupError}
                  </Text>
                ) : null}

                {lookupResult ? (
                  <Card mode="contained" style={styles.lookupResultCard}>
                    <Card.Content style={styles.lookupResultContent}>
                      <Text variant="titleMedium">
                        {lookupResult.license_plate} ({lookupResult.car_type})
                      </Text>
                      {lookupResult.owner ? (
                        <>
                          <Divider />
                          <Text variant="bodyMedium">
                            Owner: {lookupResult.owner.firstname}{" "}
                            {lookupResult.owner.lastname}
                          </Text>
                          <Text variant="bodySmall" style={styles.muted}>
                            Phone: {lookupResult.owner.phone_number}
                          </Text>
                          <Button
                            mode="outlined"
                            onPress={() =>
                              router.push({
                                pathname: "/user/[id]",
                                params: { id: String(lookupResult.owner?.id) },
                              })
                            }
                            style={styles.ownerButton}
                          >
                            View Owner Profile
                          </Button>
                        </>
                      ) : (
                        <Text variant="bodySmall" style={styles.muted}>
                          Owner information unavailable.
                        </Text>
                      )}
                    </Card.Content>
                  </Card>
                ) : null}
              </Card.Content>
            </Card>

            <Text variant="titleMedium" style={styles.sectionHeading}>
              My Vehicles
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <CarCard
            car={item}
            onEdit={handleOpenEdit}
            onDelete={(car) => setDeletingCar(car)}
          />
        )}
        ListEmptyComponent={
          loading ? (
            <View style={styles.centered}>
              <ActivityIndicator size="large" />
            </View>
          ) : (
            <View style={styles.emptyState}>
              <Text variant="titleMedium">No vehicles registered</Text>
              <Text variant="bodyMedium" style={styles.muted}>
                Tap the + button to register your first car.
              </Text>
            </View>
          )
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

      <FAB
        icon="plus"
        label="Add Car"
        style={styles.fab}
        onPress={handleOpenAdd}
      />

      <CarFormDialog
        visible={formVisible}
        mode={formMode}
        initialCar={editingCar}
        onDismiss={() => setFormVisible(false)}
        onSuccess={() => loadCars(1, false)}
      />

      <ConfirmDialog
        visible={deletingCar !== null}
        title="Delete Vehicle"
        message={
          deletingCar
            ? `Remove ${deletingCar.license_plate} (${deletingCar.car_type}) from your account?`
            : ""
        }
        confirmLabel="Delete"
        destructive
        loading={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeletingCar(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7FA",
  },
  listContent: {
    padding: 16,
    paddingBottom: 96,
    gap: 12,
  },
  headerSection: {
    gap: 14,
  },
  searchCard: {
    backgroundColor: "#FFFFFF",
  },
  searchContent: {
    gap: 10,
  },
  lookupResultCard: {
    marginTop: 4,
  },
  lookupResultContent: {
    gap: 6,
  },
  ownerButton: {
    marginTop: 4,
  },
  errorText: {
    color: "#B71C1C",
  },
  sectionHeading: {
    fontWeight: "600",
  },
  centered: {
    paddingVertical: 32,
    alignItems: "center",
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 32,
    gap: 6,
  },
  muted: {
    opacity: 0.7,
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
