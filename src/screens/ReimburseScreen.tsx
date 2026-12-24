import React, { useEffect, useState, useMemo } from "react";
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
} from "react-native";
import {
  Wallet,
  CheckCircle,
  Clock,
  XCircle,
  ArrowLeft,
  Plus,
  Calendar,
  CreditCard,
  Tag,
} from "lucide-react-native";
import { useNavigation } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import AddReimbursement from "../components/AddReimbursement";

const { width } = Dimensions.get("window");

interface Reimbursement {
  id: string;
  title: string;
  amount: number;
  displayAmount: string;
  date: string;
  fullDate: string;
  status: string;
  approvedAt?: string;
  approverName?: string;
  approverAvatar?: string;
}

const ReimburseScreen = () => {
  const navigation = useNavigation();
  const [allReimbursements, setAllReimbursements] = useState<Reimbursement[]>(
    []
  );
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [activeTab, setActiveTab] = useState("Pending");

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

  useEffect(() => {
    fetchReimbursements();
  }, []);

  const fetchReimbursements = async () => {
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

      const response = await fetch(`https://employ-trac.onrender.com/reimburse`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      const data = await response.json();
      if (data.success) {
        const formattedData = data.data.map((item: any) => ({
          id: item._id,
          title: item.title,
          amount: item.totalAmount,
          displayAmount: `₹${item.totalAmount}`,
          fullDate: new Date(item.createdAt).toLocaleDateString("en-GB", {
            day: "numeric",
            month: "long",
            year: "numeric",
          }),
          status: item.status.charAt(0).toUpperCase() + item.status.slice(1),
          approvedAt: item.updatedAt
            ? new Date(item.updatedAt).toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })
            : undefined,
          approverName: item.approver?.name,
          approverAvatar:
            item.approver?.avatar ||
            `https://ui-avatars.com/api/?name=${item.approver?.name || "Admin"}&background=6366f1&color=fff`,
        }));
        setAllReimbursements(formattedData);
      }
    } catch (error) {
      console.error("Error fetching reimbursements:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const totals = useMemo(() => {
    return {
      total: allReimbursements.reduce((acc, curr) => acc + curr.amount, 0),
      pending: allReimbursements
        .filter((r) => r.status === "Pending")
        .reduce((acc, curr) => acc + curr.amount, 0),
      approved: allReimbursements
        .filter((r) => r.status === "Approved")
        .reduce((acc, curr) => acc + curr.amount, 0),
      pendingCount: allReimbursements.filter((r) => r.status === "Pending")
        .length,
      approvedCount: allReimbursements.filter((r) => r.status === "Approved")
        .length,
      rejectedCount: allReimbursements.filter((r) => r.status === "Rejected")
        .length,
    };
  }, [allReimbursements]);

  const filteredData = allReimbursements.filter((r) => r.status === activeTab);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        stickyHeaderIndices={[0]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchReimbursements();
            }}
          />
        }
      >
        <View style={styles.headerGradient}>
          <View style={styles.topNav}>
            <TouchableOpacity
              onPress={() => (navigation as any).navigate("Dashboard")}
            >
              <ArrowLeft size={24} color="white" />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setShowAddModal(true)}
              style={styles.plusBtn}
            >
              <Plus size={24} color="white" />
            </TouchableOpacity>
          </View>

          <View style={styles.headerContent}>
            <View>
              <Text style={styles.headerTitle}>Expense Summary</Text>
              <Text style={styles.headerSubtitle}>
                Claim your expenses here.
              </Text>
            </View>
            <CreditCard
              size={60}
              color="rgba(255,255,255,0.2)"
              style={styles.bgIcon}
            />
          </View>
        </View>

        <View style={styles.summaryWrapper}>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryCardTitle}>Total Expense</Text>
            <Text style={styles.summaryCardDate}>
              Period 1 Jan 2025 - 31 Dec 2025
            </Text>

            <View style={styles.statsRow}>
              <View style={[styles.statBox, { backgroundColor: "#f0f0ff" }]}>
                <View style={styles.statLabelRow}>
                  <Tag size={12} color="#6366f1" />
                  <Text style={styles.statLabel}>Total</Text>
                </View>
                <Text style={styles.statValue}>₹ {totals.total}</Text>
              </View>

              <View style={[styles.statBox, { backgroundColor: "#fff8f0" }]}>
                <View style={styles.statLabelRow}>
                  <View style={[styles.dot, { backgroundColor: "#f59e0b" }]} />
                  <Text style={styles.statLabel}>Review</Text>
                </View>
                <Text style={styles.statValue}>₹ {totals.pending}</Text>
              </View>

              <View style={[styles.statBox, { backgroundColor: "#f0fff4" }]}>
                <View style={styles.statLabelRow}>
                  <View style={[styles.dot, { backgroundColor: "#10b981" }]} />
                  <Text style={styles.statLabel}>Approved</Text>
                </View>
                <Text style={styles.statValue}>₹ {totals.approved}</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.tabContainer}>
          {["Pending", "Approved", "Rejected"].map((tab) => (
            <TouchableOpacity
              key={tab}
              onPress={() => setActiveTab(tab)}
              style={[styles.tab, activeTab === tab && styles.activeTab]}
            >
              <Text
                style={[
                  styles.tabText,
                  activeTab === tab && styles.activeTabText,
                ]}
              >
                {tab === "Pending" ? "Review" : tab}
              </Text>
              <View
                style={[
                  styles.badge,
                  activeTab === tab ? styles.activeBadge : styles.inactiveBadge,
                ]}
              >
                <Text
                  style={[
                    styles.badgeText,
                    activeTab === tab && styles.activeBadgeText,
                  ]}
                >
                  {tab === "Pending"
                    ? totals.pendingCount
                    : tab === "Approved"
                      ? totals.approvedCount
                      : totals.rejectedCount}
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.listSection}>
          {filteredData.map((item) => (
            <View key={item.id} style={styles.transactionGroup}>
              <View style={styles.dateHeader}>
                <Calendar size={16} color="#6366f1" />
                <Text style={styles.dateHeaderText}>{item.fullDate}</Text>
              </View>
              <TouchableOpacity
                style={styles.itemCardContainer}
                onPress={() =>
                  (navigation as any).navigate("ReimburseDetail", {
                    reimburseId: item.id,
                  })
                }
              >
                <View style={styles.itemCardMain}>
                  <View style={styles.itemSplit}>
                    <Text style={styles.itemLabel}>Type</Text>
                    <Text style={styles.itemValue}>{item.title}</Text>
                  </View>
                  <View style={[styles.itemSplit, styles.borderLeft]}>
                    <Text style={styles.itemLabel}>Total Expense</Text>
                    <Text style={styles.itemValue}>{item.displayAmount}</Text>
                  </View>
                </View>

                {item.status === "Approved" && (
                  <View style={styles.approvalFooter}>
                    <View style={styles.approvalLeft}>
                      <CheckCircle size={16} color="#10b981" />
                      <Text style={styles.approvalDateText}>
                        Approved on {item.approvedAt}
                      </Text>
                    </View>
                    <View style={styles.approvalRight}>
                      <Text style={styles.byText}>By</Text>
                      <Image
                        source={{ uri: item.approverAvatar }}
                        style={styles.approverAvatar}
                      />
                      <Text style={styles.approverNameText}>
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
              <Clock size={48} color="#cbd5e1" />
              <Text style={styles.emptyText}>
                No records found in {activeTab}
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      <Modal
        visible={showAddModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <AddReimbursement
          onClose={() => setShowAddModal(false)}
          onSubmit={() => {
            setShowAddModal(false);
            fetchReimbursements();
          }}
        />
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8fafc" },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  headerGradient: {
    backgroundColor: "#6366f1",
    paddingTop: 20,
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  topNav: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  headerContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerTitle: { fontSize: 28, fontWeight: "bold", color: "white" },
  headerSubtitle: {
    fontSize: 16,
    color: "rgba(255,255,255,0.8)",
    marginTop: 4,
  },
  bgIcon: { opacity: 0.3 },
  summaryWrapper: { paddingHorizontal: 20, marginTop: 20 },
  summaryCard: {
    backgroundColor: "white",
    borderRadius: 20,
    padding: 20,
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
  },
  summaryCardTitle: { fontSize: 18, fontWeight: "bold", color: "#1e293b" },
  summaryCardDate: {
    fontSize: 13,
    color: "#64748b",
    marginTop: 4,
    marginBottom: 20,
  },
  statsRow: { flexDirection: "row", justifyContent: "space-between" },
  statBox: { width: (width - 100) / 3, padding: 12, borderRadius: 12 },
  statLabelRow: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
  statLabel: {
    fontSize: 11,
    color: "#64748b",
    marginLeft: 4,
    fontWeight: "600",
  },
  statValue: { fontSize: 16, fontWeight: "bold", color: "#1e293b" },
  dot: { width: 6, height: 6, borderRadius: 3 },
  tabContainer: {
    flexDirection: "row",
    backgroundColor: "#f1f5f9",
    margin: 20,
    padding: 6,
    borderRadius: 16,
  },
  tab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: 12,
  },
  activeTab: { backgroundColor: "#6366f1" },
  tabText: { fontSize: 14, fontWeight: "600", color: "#64748b" },
  activeTabText: { color: "white" },
  badge: {
    marginLeft: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
  },
  activeBadge: { backgroundColor: "#ef4444" },
  inactiveBadge: { backgroundColor: "#cbd5e1" },
  badgeText: { fontSize: 10, fontWeight: "bold", color: "white" },
  activeBadgeText: { color: "white" },
  listSection: { paddingHorizontal: 20 },
  transactionGroup: { marginBottom: 20 },
  dateHeader: { flexDirection: "row", alignItems: "center", marginBottom: 12 },
  dateHeaderText: {
    marginLeft: 8,
    fontSize: 15,
    fontWeight: "700",
    color: "#1e293b",
  },
  itemCardContainer: {
    backgroundColor: "#f0f9ff",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#e0f2fe",
    overflow: "hidden",
  },
  itemCardMain: {
    flexDirection: "row",
  },
  itemSplit: { flex: 1, padding: 16 },
  borderLeft: { borderLeftWidth: 1, borderLeftColor: "#e0f2fe" },
  itemLabel: { fontSize: 12, color: "#64748b", marginBottom: 4 },
  itemValue: { fontSize: 16, fontWeight: "bold", color: "#0369a1" },
  approvalFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.05)",
    backgroundColor: "rgba(16, 185, 129, 0.05)",
  },
  approvalLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  approvalDateText: {
    marginLeft: 6,
    fontSize: 12,
    color: "#10b981",
    fontWeight: "600",
  },
  approvalRight: {
    flexDirection: "row",
    alignItems: "center",
  },
  byText: {
    fontSize: 12,
    color: "#64748b",
    marginRight: 6,
  },
  approverAvatar: {
    width: 22,
    height: 22,
    borderRadius: 11,
    marginRight: 6,
  },
  approverNameText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#1e293b",
  },
  emptyState: { alignItems: "center", marginTop: 40 },
  emptyText: { color: "#94a3b8", marginTop: 12, fontSize: 16 },
  plusBtn: {
    backgroundColor: "rgba(255,255,255,0.2)",
    padding: 8,
    borderRadius: 12,
  },
});

export default ReimburseScreen;
