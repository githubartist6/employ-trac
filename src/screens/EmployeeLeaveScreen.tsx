import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Image,
  Share,
  Modal,
  SafeAreaView,
  StyleSheet,
  StatusBar,
} from "react-native";
import {
  ArrowLeft,
  CheckCircle,
  XCircle,
  Clock,
  Download,
  Calendar,
  User,
  FileText,
} from "lucide-react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Picker } from "@react-native-picker/picker";
import DateTimePicker from "@react-native-community/datetimepicker";
import LeaveBalance from "../components/LeaveBalance";

interface LeaveRequest {
  _id: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  reason: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  days: number;
}

const EmployeeLeaveScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [filteredRequests, setFilteredRequests] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [employeeName, setEmployeeName] = useState("");
  const [userProfile, setUserProfile] = useState<any>(null);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);

  const employeeId = (route.params as any)?.employeeId;

  const fetchEmployeeLeaves = async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      const response = await fetch(
        `https://employ-trac.onrender.com/leave/all/${employeeId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      const data = await response.json();
      if (data.success) {
        setLeaveRequests(data.data);
      } else {
        Alert.alert("Error", "Failed to load leave data");
      }
    } catch (error) {
      console.error("Error fetching leaves:", error);
      Alert.alert("Error", "Failed to load leave data");
    }
  };

  const fetchEmployeeData = async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      const response = await fetch(
        `https://employ-trac.onrender.com/employee/${employeeId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      const data = await response.json();
      if (data.success) {
        setEmployeeName(data.data.name);
        setUserProfile(data.data);
      }
    } catch (error) {
      console.error("Error fetching employee data:", error);
    }
  };

  const loadData = async () => {
    setLoading(true);
    await Promise.all([fetchEmployeeData(), fetchEmployeeLeaves()]);
    setLoading(false);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    let filtered = leaveRequests;

    if (selectedDate) {
      filtered = filtered.filter((leave) => {
        const leaveDate = new Date(leave.startDate);
        return leaveDate.toDateString() === selectedDate.toDateString();
      });
    } else {
      filtered = filtered.filter((leave) => {
        const leaveDate = new Date(leave.startDate);
        return (
          leaveDate.getMonth() + 1 === selectedMonth &&
          leaveDate.getFullYear() === selectedYear
        );
      });
    }

    setFilteredRequests(filtered);
  }, [leaveRequests, selectedMonth, selectedYear, selectedDate]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "approved":
        return <CheckCircle size={18} color="#10B981" />;
      case "rejected":
        return <XCircle size={18} color="#EF4444" />;
      default:
        return <Clock size={18} color="#F59E0B" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "approved":
        return "#10B981";
      case "rejected":
        return "#EF4444";
      default:
        return "#F59E0B";
    }
  };

  const exportLeaves = () => {
    setShowExportModal(true);
  };

  const exportToCSV = async () => {
    try {
      const csvData = filteredRequests.map((leave) => ({
        "Leave Type": leave.leaveType,
        "Start Date": new Date(leave.startDate).toLocaleDateString(),
        "End Date": new Date(leave.endDate).toLocaleDateString(),
        Days: leave.days,
        Status: leave.status,
        Reason: leave.reason || "",
      }));

      const csvString = [
        Object.keys(csvData[0]).join(","),
        ...csvData.map((row) =>
          Object.values(row)
            .map((val) => `"${val}"`)
            .join(",")
        ),
      ].join("\n");

      await Share.share({
        message: csvString,
        title: "Leave Records - CSV",
      });
      setShowExportModal(false);
    } catch (error) {
      Alert.alert("Error", "Failed to export CSV");
    }
  };

  const exportToExcel = async () => {
    try {
      const csvData = filteredRequests.map((leave) => ({
        "Leave Type": leave.leaveType,
        "Start Date": new Date(leave.startDate).toLocaleDateString(),
        "End Date": new Date(leave.endDate).toLocaleDateString(),
        Days: leave.days,
        Status: leave.status,
        Reason: leave.reason || "",
      }));

      const csvString = [
        Object.keys(csvData[0]).join("\t"),
        ...csvData.map((row) =>
          Object.values(row)
            .map((val) => `"${val}"`)
            .join("\t")
        ),
      ].join("\n");

      await Share.share({
        message: csvString,
        title: "Leave Records - Excel",
      });
      setShowExportModal(false);
    } catch (error) {
      Alert.alert("Error", "Failed to export Excel");
    }
  };

  const exportToPDF = async () => {
    try {
      let pdfContent = `Leave Records Report\n\n`;
      pdfContent += `Employee: ${employeeName || "All Employees"}\n`;
      pdfContent += `Period: ${new Date(
        selectedYear,
        selectedMonth - 1
      ).toLocaleString("default", { month: "long" })} ${selectedYear}\n\n`;

      pdfContent += "Leave Type\tStart Date\tEnd Date\tDays\tStatus\tReason\n";
      pdfContent += "----------\t----------\t--------\t----\t------\t------\n";

      filteredRequests.forEach((leave) => {
        pdfContent += `${leave.leaveType}\t${new Date(
          leave.startDate
        ).toLocaleDateString()}\t${new Date(leave.endDate).toLocaleDateString()}\t${
          leave.days
        }\t${leave.status}\t${leave.reason || ""}\n`;
      });

      await Share.share({
        message: pdfContent,
        title: "Leave Records - PDF",
      });
      setShowExportModal(false);
    } catch (error) {
      Alert.alert("Error", "Failed to export PDF");
    }
  };

  const onDateChange = (event: any, selected?: Date) => {
    setShowDatePicker(false);
    if (selected) setSelectedDate(selected);
  };

  const renderLeaveItem = ({ item }: { item: LeaveRequest }) => (
    <View style={styles.leaveCard}>
      <View style={styles.leaveCardHeader}>
        <View style={styles.typeRow}>
          <View style={styles.iconCircle}>
            <FileText size={18} color="#6B7280" />
          </View>
          <View style={{ marginLeft: 12 }}>
            <Text style={styles.leaveType}>{item.leaveType}</Text>
            <Text style={styles.leaveRange}>
              {new Date(item.startDate).toLocaleDateString()} -{" "}
              {new Date(item.endDate).toLocaleDateString()}
            </Text>
          </View>
        </View>
        <View style={styles.statusRow}>
          {getStatusIcon(item.status)}
          <View
            style={[
              styles.statusPill,
              { backgroundColor: `${getStatusColor(item.status)}22` },
            ]}
          >
            <Text
              style={[
                styles.statusText,
                { color: getStatusColor(item.status) },
              ]}
            >
              {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.leaveBody}>
        <View style={styles.dayBlock}>
          <Text style={styles.dayNumber}>{item.days}</Text>
          <Text style={styles.dayLabel}>Days</Text>
        </View>
        <View style={{ flex: 1 }}>
          {item.reason ? (
            <>
              <Text style={styles.reasonTitle}>Reason</Text>
              <Text style={styles.reasonText}>{item.reason}</Text>
            </>
          ) : (
            <Text style={styles.noReason}>No reason provided</Text>
          )}
        </View>
      </View>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <StatusBar barStyle="light-content" backgroundColor="#6B4BDB" />
        <ActivityIndicator size="large" color="#6B4BDB" />
        <Text style={styles.loadingText}>Loading leave data...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#6B4BDB" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View
          style={{ backgroundColor: "#7B61FF" }}
          className="pt-12 pb-6 px-4 rounded-b-3xl"
        >
          <View className="flex-row justify-between items-center mb-6">
            <TouchableOpacity
              style={{ flexDirection: "row", alignItems: "center" }}
              onPress={() => navigation.goBack()}
            >
              <ArrowLeft size={26} color="#FFFFFF" />
              <Text
                style={{
                  color: "#FFFFFF",
                  fontWeight: "600",
                  marginLeft: 6,
                  fontSize: 16,
                }}
              >
                Back
              </Text>
            </TouchableOpacity>
            <Text style={{ fontSize: 20, fontWeight: "700", color: "#FFFFFF" }}>
              {employeeName ? `${employeeName}'s Leaves` : "Employee Leaves"}
            </Text>

            <TouchableOpacity onPress={exportLeaves}>
              <Download size={26} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
          {/* Profile Card */}
          <View className="bg-white rounded-2xl p-4 flex-row items-center shadow-md">
            <Image
              source={{
                uri: userProfile?.profilePicture
                  ? `https://employ-trac.onrender.com/${userProfile.profilePicture}`
                  : "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=900&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8M3x8dXNlcnxlbnwwfHwwfHx8MA%3D%3D",
              }}
              className="w-16 h-16 rounded-full"
            />
            <View className="ml-4 flex-1">
              <Text className="text-[#212121] font-bold text-lg">
                {userProfile?.name}
              </Text>
              <Text className="text-[#757575]">{userProfile?.position}</Text>
              <Text className="text-[#757575] text-sm">
                {userProfile?.department}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Leave Balance</Text>
          <LeaveBalance employeeId={employeeId} refresh={refreshing} />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Filters</Text>
          <View style={styles.filterCard}>
            <View style={styles.pickerRow}>
              <View style={styles.pickerContainer}>
                <Text style={styles.pickerLabel}>Month</Text>
                <View style={styles.pickerBox}>
                  <Picker
                    selectedValue={selectedMonth}
                    onValueChange={(itemValue) => setSelectedMonth(itemValue)}
                    style={styles.picker}
                  >
                    {Array.from({ length: 12 }, (_, i) => i + 1).map(
                      (month) => (
                        <Picker.Item
                          key={month}
                          label={new Date(0, month - 1).toLocaleString(
                            "default",
                            { month: "long" }
                          )}
                          value={month}
                        />
                      )
                    )}
                  </Picker>
                </View>
              </View>

              <View style={styles.pickerContainer}>
                <Text style={styles.pickerLabel}>Year</Text>
                <View style={styles.pickerBox}>
                  <Picker
                    selectedValue={selectedYear}
                    onValueChange={(itemValue) => setSelectedYear(itemValue)}
                    style={styles.picker}
                  >
                    {Array.from(
                      { length: 10 },
                      (_, i) => new Date().getFullYear() - 5 + i
                    ).map((year) => (
                      <Picker.Item
                        key={year}
                        label={year.toString()}
                        value={year}
                      />
                    ))}
                  </Picker>
                </View>
              </View>
            </View>

            <TouchableOpacity
              style={styles.dateBtn}
              onPress={() => setShowDatePicker(true)}
            >
              <Calendar size={18} color="#6B4BDB" />
              <Text style={styles.dateBtnText}>
                {selectedDate
                  ? selectedDate.toLocaleDateString()
                  : "Select Specific Date"}
              </Text>
            </TouchableOpacity>

            {selectedDate && (
              <TouchableOpacity
                onPress={() => setSelectedDate(null)}
                style={styles.clearDate}
              >
                <Text style={styles.clearDateText}>Clear Date Filter</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Leave Requests</Text>
          <View style={styles.listCard}>
            {filteredRequests.length > 0 ? (
              <FlatList
                data={filteredRequests}
                renderItem={renderLeaveItem}
                keyExtractor={(item) => item._id}
                scrollEnabled={false}
                showsVerticalScrollIndicator={false}
              />
            ) : (
              <View style={styles.emptyBlock}>
                <Text style={styles.emptyText}>
                  No leave records found for selected filters
                </Text>
              </View>
            )}
          </View>
        </View>

        {showDatePicker && (
          <DateTimePicker
            value={selectedDate || new Date()}
            mode="date"
            display="default"
            onChange={onDateChange}
          />
        )}

        <Modal
          visible={showExportModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowExportModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>Export Leave Records</Text>

              <TouchableOpacity
                style={[styles.modalAction, { backgroundColor: "#10B981" }]}
                onPress={exportToCSV}
              >
                <Text style={styles.modalActionText}>Export as CSV</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalAction, { backgroundColor: "#3B82F6" }]}
                onPress={exportToExcel}
              >
                <Text style={styles.modalActionText}>Export as Excel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalAction, { backgroundColor: "#EF4444" }]}
                onPress={exportToPDF}
              >
                <Text style={styles.modalActionText}>Export as PDF</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalAction, { backgroundColor: "#6B7280" }]}
                onPress={() => setShowExportModal(false)}
              >
                <Text style={styles.modalActionText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F7FB", marginTop: 2 },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#6B4BDB",
  },
  loadingText: { marginTop: 12, color: "#FFFFFF" },
  header: {
    backgroundColor: "#6B4BDB",
    paddingBottom: 18,
    paddingTop: 12,
    paddingHorizontal: 16,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  headerTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  backBtn: { padding: 8 },
  exportBtn: { padding: 8 },
  headerTitle: { color: "#FFFFFF", fontSize: 18, fontWeight: "700" },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 12,
    backgroundColor: "#F3F4F6",
  },
  profileInfo: { marginLeft: 12, flex: 1 },
  profileName: { fontSize: 16, fontWeight: "700", color: "#111827" },
  profileMeta: { color: "#6B7280", marginTop: 4 },
  metaRow: { flexDirection: "row", alignItems: "center", marginTop: 6 },
  metaText: { color: "#6B7280", marginLeft: 6, marginRight: 10 },
  section: { paddingHorizontal: 16, marginTop: 18 },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 12,
  },
  filterCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  pickerRow: { flexDirection: "row", justifyContent: "space-between" },
  pickerContainer: { flex: 1, marginRight: 8 },
  pickerLabel: { color: "#6B7280", fontSize: 12, marginBottom: 6 },
  pickerBox: {
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 8,
    overflow: "hidden",
  },
  picker: { height: 50, width: "100%" },
  dateBtn: {
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: 10,
    backgroundColor: "#EEF2FF",
  },
  dateBtnText: { marginLeft: 8, color: "#6B4BDB", fontWeight: "600" },
  clearDate: { marginTop: 8, alignItems: "center" },
  clearDateText: { color: "#EF4444", fontWeight: "600" },
  listCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  leaveCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#F3F4F6",
  },
  leaveCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  typeRow: { flexDirection: "row", alignItems: "center" },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: "#F8FAFC",
    justifyContent: "center",
    alignItems: "center",
  },
  leaveType: { fontSize: 15, fontWeight: "700", color: "#111827" },
  leaveRange: { color: "#6B7280", marginTop: 4 },
  statusRow: { alignItems: "flex-end" },
  statusPill: {
    marginTop: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusText: { fontWeight: "700", fontSize: 12 },
  leaveBody: { flexDirection: "row", alignItems: "center", marginTop: 12 },
  dayBlock: {
    width: 72,
    height: 72,
    borderRadius: 10,
    backgroundColor: "#F8FAFC",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  dayNumber: { fontSize: 20, fontWeight: "800", color: "#111827" },
  dayLabel: { color: "#6B7280", fontSize: 12 },
  reasonTitle: { fontSize: 13, fontWeight: "700", color: "#111827" },
  reasonText: { color: "#6B7280", marginTop: 6 },
  noReason: { color: "#9CA3AF" },
  emptyBlock: { padding: 32, justifyContent: "center", alignItems: "center" },
  emptyText: { color: "#6B7280" },
  modalOverlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.45)",
  },
  modalCard: {
    width: "86%",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 18,
    alignItems: "center",
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: "#111827",
    marginBottom: 12,
  },
  modalAction: {
    width: "100%",
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 8,
    alignItems: "center",
  },
  modalActionText: { color: "#FFFFFF", fontWeight: "700" },
});

export default EmployeeLeaveScreen;
