import React, { useEffect, useState, useMemo, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  BackHandler,
  ActivityIndicator,
  Alert,
  Modal,
  RefreshControl,
  Dimensions,
  Image,
  StatusBar,
  TextInput,
} from "react-native";
import {
  CheckCircle,
  Clock,
  ArrowLeft,
  Plus,
  Calendar,
  CreditCard,
  Tag,
  Search,
  X,
  ArrowUpDown,
  ChevronRight,
} from "lucide-react-native";
import { useNavigation } from "@react-navigation/native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";
import AddReimbursement from "../components/AddReimbursement";

const { width } = Dimensions.get("window");

const COLORS = {
  navy: "#263B80",
  purple: "#7B61FF",
  violet: "#5B3BFF",
  blue: "#4F6BED",
  background: "#F4F6FC",
  lavender: "#EEF0FF",
  text: "#263247",
  muted: "#8791A5",
  border: "#E8ECF4",
  green: "#15803D",
  orange: "#EA8A25",
  red: "#DC5454",
};

interface Reimbursement {
  id: string;
  title: string;
  amount: number;
  displayAmount: string;
  createdAtMs: number;
  fullDate: string;
  status: "Pending" | "Approved" | "Rejected";
  approvedAt?: string;
  approverName?: string;
  approverAvatar?: string;
}

const ReimburseScreen = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();

  const [allReimbursements, setAllReimbursements] = useState<Reimbursement[]>(
    []
  );
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [activeTab, setActiveTab] = useState<
    "Pending" | "Approved" | "Rejected"
  >("Pending");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "amount">(
    "newest"
  );

  useEffect(() => {
    const backAction = () => {
      (navigation as any).navigate("Dashboard");
      return true;
    };
    const backHandler = BackHandler.addEventListener(
      "hardwareBackPress",
      backAction
    );
    return () => backHandler.remove();
  }, [navigation]);

  const fetchReimbursements = useCallback(async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      if (!token) {
        Alert.alert(
          "Error",
          "No authentication token found. Please login again."
        );
        (navigation as any).navigate("EmployeeLogin");
        return;
      }

      const response = await fetch(
        "https://employ-trac.onrender.com/reimburse",
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      const data = await response.json();
      if (data?.success && Array.isArray(data?.data)) {
        const formattedData: Reimbursement[] = data.data.map((item: any) => {
          const rawStatus = String(item.status || "pending").toLowerCase();
          const normalizedStatus: "Pending" | "Approved" | "Rejected" =
            rawStatus === "approved"
              ? "Approved"
              : rawStatus === "rejected"
                ? "Rejected"
                : "Pending";

          const createdMs = item.createdAt
            ? new Date(item.createdAt).getTime() || 0
            : 0;
          const amount = Number(item.totalAmount) || 0;
          const approverName = item.approver?.name || "Admin";

          return {
            id: item._id,
            title: item.title || "Expense Claim",
            amount,
            displayAmount: `₹${amount.toLocaleString("en-IN")}`,
            createdAtMs: createdMs,
            fullDate: createdMs
              ? new Date(createdMs).toLocaleDateString("en-GB", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })
              : "Date unavailable",
            status: normalizedStatus,
            approvedAt: item.updatedAt
              ? new Date(item.updatedAt).toLocaleDateString("en-GB", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })
              : undefined,
            approverName,
            approverAvatar:
              item.approver?.avatar ||
              `https://ui-avatars.com/api/?name=${encodeURIComponent(approverName)}&background=7B61FF&color=fff`,
          };
        });
        setAllReimbursements(formattedData);
      }
    } catch (error) {
      console.error("Error fetching reimbursements:", error);
      Alert.alert("Error", "Unable to fetch reimbursements. Please try again.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [navigation]);

  useEffect(() => {
    fetchReimbursements();
  }, [fetchReimbursements]);

  const totals = useMemo(() => {
    const sumBy = (st: Reimbursement["status"]) =>
      allReimbursements
        .filter((r) => r.status === st)
        .reduce((acc, curr) => acc + curr.amount, 0);

    return {
      total: allReimbursements.reduce((acc, curr) => acc + curr.amount, 0),
      pending: sumBy("Pending"),
      approved: sumBy("Approved"),
      rejected: sumBy("Rejected"),
      pendingCount: allReimbursements.filter((r) => r.status === "Pending")
        .length,
      approvedCount: allReimbursements.filter((r) => r.status === "Approved")
        .length,
      rejectedCount: allReimbursements.filter((r) => r.status === "Rejected")
        .length,
    };
  }, [allReimbursements]);

  const filteredData = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = allReimbursements.filter((r) => {
      if (r.status !== activeTab) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.fullDate.toLowerCase().includes(q) ||
        String(r.amount).includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "amount") return b.amount - a.amount;
      if (sortBy === "oldest") return a.createdAtMs - b.createdAtMs;
      return b.createdAtMs - a.createdAtMs;
    });
  }, [allReimbursements, activeTab, searchQuery, sortBy]);

  const cycleSort = () => {
    Haptics.selectionAsync();
    setSortBy((prev) =>
      prev === "newest" ? "oldest" : prev === "oldest" ? "amount" : "newest"
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.purple} />
      </View>
    );
  }

  const currentYear = new Date().getFullYear();

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.purple} />

      {/* Top Purple Inset Strip */}
      <View
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: insets.top + 90,
          backgroundColor: COLORS.purple,
        }}
      />

      {/* Curved Purple Header */}
      <View
        style={[
          styles.headerGradient,
          { paddingTop: insets.top + 14 },
        ]}
      >
        <View style={styles.topNav}>
          <TouchableOpacity
            onPress={() => {
              Haptics.selectionAsync();
              (navigation as any).navigate("Dashboard");
            }}
            style={styles.iconBtn}
            activeOpacity={0.75}
          >
            <ArrowLeft size={21} color="white" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => {
              Haptics.selectionAsync();
              setShowAddModal(true);
            }}
            style={styles.iconBtn}
            activeOpacity={0.75}
          >
            <Plus size={22} color="white" />
          </TouchableOpacity>
        </View>

        <View style={styles.headerContent}>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>Expense Summary</Text>
            <Text style={styles.headerSubtitle}>
              Claim and track your reimbursements.
            </Text>
          </View>
          <CreditCard
            size={54}
            color="rgba(255,255,255,0.22)"
            style={styles.bgIcon}
          />
        </View>
      </View>

      <ScrollView
        style={{ flex: 1, backgroundColor: COLORS.background }}
        contentContainerStyle={{ paddingBottom: 36 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={COLORS.purple}
            onRefresh={() => {
              Haptics.selectionAsync();
              setRefreshing(true);
              fetchReimbursements();
            }}
          />
        }
      >
        {/* Summary Card */}
        <View style={styles.summaryWrapper}>
          <View style={styles.summaryCard}>
            <View style={styles.summaryTopRow}>
              <View>
                <Text style={styles.summaryCardTitle}>Total Expense</Text>
                <Text style={styles.summaryCardDate}>
                  Period 1 Jan {currentYear} - 31 Dec {currentYear}
                </Text>
              </View>
              <View style={styles.countPill}>
                <Text style={styles.countPillText}>
                  {allReimbursements.length} claims
                </Text>
              </View>
            </View>

            <View style={styles.statsRow}>
              <View style={[styles.statBox, { backgroundColor: COLORS.lavender }]}>
                <View style={styles.statLabelRow}>
                  <Tag size={12} color={COLORS.purple} />
                  <Text style={styles.statLabel}>Total</Text>
                </View>
                <Text style={styles.statValue} numberOfLines={1}>
                  ₹{totals.total.toLocaleString("en-IN")}
                </Text>
              </View>

              <View style={[styles.statBox, { backgroundColor: "#FFF7EC" }]}>
                <View style={styles.statLabelRow}>
                  <View style={[styles.dot, { backgroundColor: COLORS.orange }]} />
                  <Text style={styles.statLabel}>Review</Text>
                </View>
                <Text style={styles.statValue} numberOfLines={1}>
                  ₹{totals.pending.toLocaleString("en-IN")}
                </Text>
              </View>

              <View style={[styles.statBox, { backgroundColor: "#ECFDF3" }]}>
                <View style={styles.statLabelRow}>
                  <View style={[styles.dot, { backgroundColor: COLORS.green }]} />
                  <Text style={styles.statLabel}>Approved</Text>
                </View>
                <Text style={styles.statValue} numberOfLines={1}>
                  ₹{totals.approved.toLocaleString("en-IN")}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Status Tabs */}
        <View style={styles.tabContainer}>
          {(["Pending", "Approved", "Rejected"] as const).map((tab) => {
            const isActive = activeTab === tab;
            const count =
              tab === "Pending"
                ? totals.pendingCount
                : tab === "Approved"
                  ? totals.approvedCount
                  : totals.rejectedCount;

            return (
              <TouchableOpacity
                key={tab}
                onPress={() => {
                  Haptics.selectionAsync();
                  setActiveTab(tab);
                }}
                activeOpacity={0.8}
                style={[styles.tab, isActive && styles.activeTab]}
              >
                <Text style={[styles.tabText, isActive && styles.activeTabText]}>
                  {tab === "Pending" ? "Review" : tab}
                </Text>
                <View
                  style={[
                    styles.badge,
                    isActive ? styles.activeBadge : styles.inactiveBadge,
                  ]}
                >
                  <Text
                    style={[
                      styles.badgeText,
                      isActive && styles.activeBadgeText,
                    ]}
                  >
                    {count}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Search & Sort Bar */}
        <View style={styles.filterRow}>
          <View style={styles.searchBox}>
            <Search size={17} color={COLORS.muted} />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search title, date, or amount..."
              placeholderTextColor={COLORS.muted}
              style={styles.searchInput}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery("")}>
                <X size={16} color={COLORS.muted} />
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            onPress={cycleSort}
            activeOpacity={0.75}
            style={styles.sortBtn}
          >
            <ArrowUpDown size={14} color={COLORS.navy} />
            <Text style={styles.sortText}>
              {sortBy === "newest"
                ? "New"
                : sortBy === "oldest"
                  ? "Old"
                  : "₹ High"}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Claims List */}
        <View style={styles.listSection}>
          {filteredData.map((item) => (
            <View key={item.id} style={styles.transactionGroup}>
              <View style={styles.dateHeader}>
                <Calendar size={15} color={COLORS.purple} />
                <Text style={styles.dateHeaderText}>{item.fullDate}</Text>
              </View>

              <TouchableOpacity
                activeOpacity={0.8}
                style={styles.itemCardContainer}
                onPress={() => {
                  Haptics.selectionAsync();
                  (navigation as any).navigate("ReimburseDetail", {
                    reimburseId: item.id,
                  });
                }}
              >
                <View style={styles.itemCardMain}>
                  <View style={styles.itemSplit}>
                    <Text style={styles.itemLabel}>Type</Text>
                    <Text style={styles.itemValue} numberOfLines={1}>
                      {item.title}
                    </Text>
                  </View>
                  <View style={[styles.itemSplit, styles.borderLeft]}>
                    <Text style={styles.itemLabel}>Total Expense</Text>
                    <View style={styles.amountRow}>
                      <Text style={styles.itemValue}>{item.displayAmount}</Text>
                      <ChevronRight size={17} color={COLORS.muted} />
                    </View>
                  </View>
                </View>

                {item.status === "Approved" && (
                  <View style={styles.approvalFooter}>
                    <View style={styles.approvalLeft}>
                      <CheckCircle size={15} color={COLORS.green} />
                      <Text style={styles.approvalDateText}>
                        Approved on {item.approvedAt || "—"}
                      </Text>
                    </View>
                    <View style={styles.approvalRight}>
                      <Text style={styles.byText}>By</Text>
                      <Image
                        source={{ uri: item.approverAvatar }}
                        style={styles.approverAvatar}
                      />
                      <Text style={styles.approverNameText} numberOfLines={1}>
                        {item.approverName}
                      </Text>
                    </View>
                  </View>
                )}
              </TouchableOpacity>
            </View>
          ))}

          {filteredData.length === 0 && (
            <View style={styles.emptyState}>
              <View style={styles.emptyIconBox}>
                <Clock size={30} color={COLORS.purple} />
              </View>
              <Text style={styles.emptyTitle}>
                No records in {activeTab === "Pending" ? "Review" : activeTab}
              </Text>
              <Text style={styles.emptyText}>
                Tap + in the header to submit a new expense claim.
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      <Modal
        visible={showAddModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowAddModal(false)}
      >
        <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.background }}>
          <AddReimbursement
            onClose={() => setShowAddModal(false)}
            onSubmit={() => {
              setShowAddModal(false);
              setLoading(true);
              fetchReimbursements();
            }}
          />
        </SafeAreaView>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: COLORS.background,
  },
  headerGradient: {
    backgroundColor: COLORS.purple,
    paddingHorizontal: 20,
    paddingBottom: 22,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    overflow: "hidden",
  },
  topNav: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  iconBtn: {
    backgroundColor: "rgba(255,255,255,0.18)",
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  headerContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerTitle: { fontSize: 26, fontWeight: "bold", color: "#FFFFFF" },
  headerSubtitle: {
    fontSize: 13,
    color: "rgba(255,255,255,0.85)",
    marginTop: 4,
  },
  bgIcon: { marginLeft: 12 },
  summaryWrapper: { paddingHorizontal: 18, marginTop: 18 },
  summaryCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: COLORS.navy,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
  },
  summaryTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  summaryCardTitle: { fontSize: 16, fontWeight: "700", color: COLORS.text },
  summaryCardDate: { fontSize: 12, color: COLORS.muted, marginTop: 3 },
  countPill: {
    backgroundColor: COLORS.lavender,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  countPillText: { fontSize: 11, fontWeight: "700", color: COLORS.purple },
  statsRow: { flexDirection: "row", justifyContent: "space-between" },
  statBox: {
    width: (width - 104) / 3,
    padding: 11,
    borderRadius: 14,
  },
  statLabelRow: { flexDirection: "row", alignItems: "center", marginBottom: 6 },
  statLabel: {
    fontSize: 11,
    color: COLORS.muted,
    marginLeft: 4,
    fontWeight: "600",
  },
  statValue: { fontSize: 14, fontWeight: "bold", color: COLORS.navy },
  dot: { width: 6, height: 6, borderRadius: 3 },
  tabContainer: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    marginHorizontal: 18,
    marginTop: 16,
    padding: 5,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: 12,
  },
  activeTab: { backgroundColor: COLORS.purple },
  tabText: { fontSize: 13, fontWeight: "600", color: COLORS.muted },
  activeTabText: { color: "#FFFFFF" },
  badge: {
    marginLeft: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
  },
  activeBadge: { backgroundColor: COLORS.navy },
  inactiveBadge: { backgroundColor: COLORS.lavender },
  badgeText: { fontSize: 10, fontWeight: "bold", color: COLORS.navy },
  activeBadgeText: { color: "#FFFFFF" },
  filterRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    marginTop: 12,
    marginBottom: 14,
  },
  searchBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
    fontSize: 13,
    color: COLORS.text,
  },
  sortBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.lavender,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 14,
  },
  sortText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.navy,
    marginLeft: 5,
  },
  listSection: { paddingHorizontal: 18 },
  transactionGroup: { marginBottom: 16 },
  dateHeader: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
  dateHeaderText: {
    marginLeft: 7,
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.navy,
  },
  itemCardContainer: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: "hidden",
  },
  itemCardMain: { flexDirection: "row" },
  itemSplit: { flex: 1, padding: 15 },
  borderLeft: { borderLeftWidth: 1, borderLeftColor: COLORS.border },
  itemLabel: { fontSize: 11, color: COLORS.muted, marginBottom: 4 },
  itemValue: { fontSize: 15, fontWeight: "700", color: COLORS.text },
  amountRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  approvalFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.lavender,
  },
  approvalLeft: { flexDirection: "row", alignItems: "center" },
  approvalDateText: {
    marginLeft: 6,
    fontSize: 11,
    color: COLORS.green,
    fontWeight: "600",
  },
  approvalRight: { flexDirection: "row", alignItems: "center" },
  byText: { fontSize: 11, color: COLORS.muted, marginRight: 5 },
  approverAvatar: {
    width: 20,
    height: 20,
    borderRadius: 10,
    marginRight: 5,
  },
  approverNameText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.navy,
    maxWidth: 90,
  },
  emptyState: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    paddingVertical: 36,
    paddingHorizontal: 24,
    marginTop: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyIconBox: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: COLORS.lavender,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: {
    color: COLORS.navy,
    marginTop: 12,
    fontSize: 15,
    fontWeight: "700",
  },
  emptyText: {
    color: COLORS.muted,
    marginTop: 4,
    fontSize: 12,
    textAlign: "center",
  },
});

export default ReimburseScreen;