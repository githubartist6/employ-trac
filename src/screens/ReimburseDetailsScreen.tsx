import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from "react-native";
import {
  ArrowLeft,
  Wallet,
  Calendar,
  MapPin,
  FileText,
  DollarSign,
} from "lucide-react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";

interface ReimbursementDetail {
  _id: string;
  reimburseType: string;
  title: string;
  purpose?: string;
  startDate?: string;
  endDate?: string;
  client: string;
  mode?: string;
  ticketAmount?: number;
  lodgingYesNo?: string;
  lodgingLocation?: string;
  hotelName?: string;
  lodgingAmount?: number;
  foodYesNo?: string;
  foodAmount?: number;
  grandTotal?: number;
  location?: string;
  lodging?: number;
  food?: number;
  localConveyance?: number;
  totalAmount: number;
  vehicleType?: string;
  description: string;
  travelReceipt?: string;
  lodgingReceipt?: string;
  foodReceipt?: string;
  status: string;
  createdAt: string;
  employee?: {
    _id: string;
    name: string;
    email: string;
  };
  approver?: {
    _id: string;
    name: string;
    email: string;
  };
}

const ReimburseDetailScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { reimburseId } = route.params as { reimburseId: string };
  const [reimbursement, setReimbursement] =
    useState<ReimbursementDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchReimbursementDetail();
  }, []);

  const fetchReimbursementDetail = async () => {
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
        `https://employ-trac.onrender.com/reimburse/${reimburseId}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to fetch reimbursement details");
      }

      const data = await response.json();
      if (data.success) {
        setReimbursement(data.data);
      } else {
        throw new Error(data.message || "Failed to load reimbursement details");
      }
    } catch (error) {
      console.error("Error fetching reimbursement details:", error);
      Alert.alert(
        "Error",
        (error as Error).message || "Failed to load reimbursement details"
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchReimbursementDetail();
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "approved":
        return "✅";
      case "pending":
        return "⏳";
      case "rejected":
        return "❌";
      default:
        return "❓";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "approved":
        return "#4CAF50";
      case "pending":
        return "#FF9800";
      case "rejected":
        return "#F44336";
      default:
        return "#757575";
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.headerBar}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <ArrowLeft size={24} color="#2196F3" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Reimbursement Details</Text>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2196F3" />
          <Text style={styles.loadingText}>Loading details...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!reimbursement) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.headerBar}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <ArrowLeft size={24} color="#2196F3" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Reimbursement Details</Text>
        </View>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Reimbursement not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.headerBar}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <ArrowLeft size={24} color="#2196F3" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Reimbursement Details</Text>
      </View>

      <ScrollView
        style={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View style={styles.header}>
          <View style={styles.iconContainer}>
            <Wallet size={32} color="#2196F3" />
          </View>
          <Text style={styles.title}>{reimbursement.title}</Text>
          <View style={styles.statusContainer}>
            <Text
              style={[
                styles.statusText,
                { color: getStatusColor(reimbursement.status) },
              ]}
            >
              {getStatusIcon(reimbursement.status)}{" "}
              {reimbursement.status.charAt(0).toUpperCase() +
                reimbursement.status.slice(1)}
            </Text>
          </View>
        </View>

        <View style={styles.detailsContainer}>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Basic Information</Text>
            <View style={styles.detailRow}>
              <Text style={styles.label}>Type:</Text>
              <Text style={styles.value}>{reimbursement.reimburseType}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.label}>Title:</Text>
              <Text style={styles.value}>{reimbursement.title}</Text>
            </View>
            {reimbursement.purpose && (
              <View style={styles.detailRow}>
                <Text style={styles.label}>Purpose:</Text>
                <Text style={styles.value}>{reimbursement.purpose}</Text>
              </View>
            )}
            <View style={styles.detailRow}>
              <Text style={styles.label}>Client:</Text>
              <Text style={styles.value}>{reimbursement.client}</Text>
            </View>
            {reimbursement.startDate && (
              <View style={styles.detailRow}>
                <Text style={styles.label}>Start Date:</Text>
                <Text style={styles.value}>
                  {new Date(reimbursement.startDate).toLocaleDateString()}
                </Text>
              </View>
            )}
            {reimbursement.endDate && (
              <View style={styles.detailRow}>
                <Text style={styles.label}>End Date:</Text>
                <Text style={styles.value}>
                  {new Date(reimbursement.endDate).toLocaleDateString()}
                </Text>
              </View>
            )}
            {reimbursement.location && (
              <View style={styles.detailRow}>
                <Text style={styles.label}>Location:</Text>
                <Text style={styles.value}>{reimbursement.location}</Text>
              </View>
            )}
            {reimbursement.vehicleType && (
              <View style={styles.detailRow}>
                <Text style={styles.label}>Vehicle Type:</Text>
                <Text style={styles.value}>{reimbursement.vehicleType}</Text>
              </View>
            )}
          </View>

          {reimbursement.reimburseType === "Tour" && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Tour Details</Text>
              {reimbursement.mode && (
                <View style={styles.detailRow}>
                  <Text style={styles.label}>Mode:</Text>
                  <Text style={styles.value}>{reimbursement.mode}</Text>
                </View>
              )}
              {reimbursement.ticketAmount && reimbursement.ticketAmount > 0 && (
                <View style={styles.detailRow}>
                  <Text style={styles.label}>Ticket Amount:</Text>
                  <Text style={styles.value}>
                    ₹{reimbursement.ticketAmount}
                  </Text>
                </View>
              )}
              {reimbursement.lodgingYesNo && (
                <View style={styles.detailRow}>
                  <Text style={styles.label}>Lodging Required:</Text>
                  <Text style={styles.value}>
                    {reimbursement.lodgingYesNo === "yes" ? "Yes" : "No"}
                  </Text>
                </View>
              )}
              {reimbursement.lodgingYesNo === "yes" &&
                reimbursement.lodgingLocation && (
                  <View style={styles.detailRow}>
                    <Text style={styles.label}>Lodging Location:</Text>
                    <Text style={styles.value}>
                      {reimbursement.lodgingLocation}
                    </Text>
                  </View>
                )}
              {reimbursement.lodgingYesNo === "yes" &&
                reimbursement.hotelName && (
                  <View style={styles.detailRow}>
                    <Text style={styles.label}>Hotel Name:</Text>
                    <Text style={styles.value}>{reimbursement.hotelName}</Text>
                  </View>
                )}
              {reimbursement.lodgingAmount &&
                reimbursement.lodgingAmount > 0 && (
                  <View style={styles.detailRow}>
                    <Text style={styles.label}>Lodging Amount:</Text>
                    <Text style={styles.value}>
                      ₹{reimbursement.lodgingAmount}
                    </Text>
                  </View>
                )}
              {reimbursement.foodYesNo && (
                <View style={styles.detailRow}>
                  <Text style={styles.label}>Food Required:</Text>
                  <Text style={styles.value}>
                    {reimbursement.foodYesNo === "yes" ? "Yes" : "No"}
                  </Text>
                </View>
              )}
              {reimbursement.foodAmount && reimbursement.foodAmount > 0 && (
                <View style={styles.detailRow}>
                  <Text style={styles.label}>Food Amount:</Text>
                  <Text style={styles.value}>₹{reimbursement.foodAmount}</Text>
                </View>
              )}
              {reimbursement.grandTotal && reimbursement.grandTotal > 0 && (
                <View style={[styles.detailRow, styles.totalRow]}>
                  <Text style={styles.totalLabel}>Grand Total:</Text>
                  <Text style={styles.totalValue}>
                    ₹{reimbursement.grandTotal}
                  </Text>
                </View>
              )}
            </View>
          )}

          {reimbursement.reimburseType === "LocalTravel" && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Local Travel Expenses</Text>
              {reimbursement.lodging && reimbursement.lodging > 0 && (
                <View style={styles.detailRow}>
                  <Text style={styles.label}>Lodging:</Text>
                  <Text style={styles.value}>₹{reimbursement.lodging}</Text>
                </View>
              )}
              {reimbursement.food && reimbursement.food > 0 && (
                <View style={styles.detailRow}>
                  <Text style={styles.label}>Food:</Text>
                  <Text style={styles.value}>₹{reimbursement.food}</Text>
                </View>
              )}
              {reimbursement.localConveyance &&
                reimbursement.localConveyance > 0 && (
                  <View style={styles.detailRow}>
                    <Text style={styles.label}>Local Conveyance:</Text>
                    <Text style={styles.value}>
                      ₹{reimbursement.localConveyance}
                    </Text>
                  </View>
                )}
            </View>
          )}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Total Amount</Text>
            <View style={[styles.detailRow, styles.totalRow]}>
              <Text style={styles.totalLabel}>Total Amount:</Text>
              <Text style={styles.totalValue}>
                ₹{reimbursement.totalAmount}
              </Text>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Description</Text>
            <Text style={styles.description}>{reimbursement.description}</Text>
          </View>

          {(reimbursement.travelReceipt ||
            reimbursement.lodgingReceipt ||
            reimbursement.foodReceipt) && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Receipts</Text>
              {reimbursement.travelReceipt && (
                <View style={styles.detailRow}>
                  <Text style={styles.label}>Travel Receipt:</Text>
                  <Text style={styles.value}>Attached</Text>
                </View>
              )}
              {reimbursement.lodgingReceipt && (
                <View style={styles.detailRow}>
                  <Text style={styles.label}>Lodging Receipt:</Text>
                  <Text style={styles.value}>Attached</Text>
                </View>
              )}
              {reimbursement.foodReceipt && (
                <View style={styles.detailRow}>
                  <Text style={styles.label}>Food Receipt:</Text>
                  <Text style={styles.value}>Attached</Text>
                </View>
              )}
            </View>
          )}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Submission Details</Text>
            <View style={styles.detailRow}>
              <Text style={styles.label}>Submitted On:</Text>
              <Text style={styles.value}>
                {new Date(reimbursement.createdAt).toLocaleDateString()}
              </Text>
            </View>
            {reimbursement.employee && (
              <View style={styles.detailRow}>
                <Text style={styles.label}>Submitted By:</Text>
                <Text style={styles.value}>{reimbursement.employee.name}</Text>
              </View>
            )}
            {reimbursement.approver &&
              (reimbursement.status === "approved" ||
                reimbursement.status === "rejected") && (
                <View style={styles.detailRow}>
                  <Text style={styles.label}>
                    {reimbursement.status === "approved" ? "Approved By:" : "Rejected By:"}
                  </Text>
                  <Text style={styles.value}>
                    {reimbursement.approver.name}
                  </Text>
                </View>
              )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F7F7F7",
  },
  headerBar: {
    backgroundColor: "white",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
  },
  backButton: {
    marginRight: 12,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#212121",
  },
  scrollContainer: {
    flex: 1,
  },
  header: {
    backgroundColor: "#2196F3",
    paddingTop: 40,
    paddingBottom: 30,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    alignItems: "center",
  },
  iconContainer: {
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    padding: 16,
    borderRadius: 50,
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "white",
    marginBottom: 8,
    textAlign: "center",
  },
  statusContainer: {
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  statusText: {
    fontSize: 16,
    fontWeight: "600",
  },
  detailsContainer: {
    padding: 20,
  },
  section: {
    backgroundColor: "white",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#212121",
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
  },
  label: {
    fontSize: 15,
    color: "#757575",
    flex: 1,
  },
  value: {
    fontSize: 16,
    color: "#212121",
    fontWeight: "500",
    flex: 2,
    textAlign: "right",
  },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: "#E0E0E0",
    paddingTop: 12,
    marginTop: 8,
  },
  totalLabel: {
    fontSize: 18,
    color: "#212121",
    fontWeight: "bold",
    flex: 1,
  },
  totalValue: {
    fontSize: 18,
    color: "#2196F3",
    fontWeight: "bold",
    flex: 2,
    textAlign: "right",
  },
  description: {
    fontSize: 16,
    color: "#212121",
    lineHeight: 24,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: "#757575",
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  errorText: {
    fontSize: 18,
    color: "#F44336",
  },
});

export default ReimburseDetailScreen;
