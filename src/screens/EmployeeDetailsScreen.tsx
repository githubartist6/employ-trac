import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  TextInput,
  FlatList,
  KeyboardTypeOptions,
  ActivityIndicator,
  Alert,
  RefreshControl,
  ViewStyle,
} from "react-native";
import {
  ArrowLeft,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Building,
  Edit3,
  Save,
  X,
  Clock,
  CalendarDays,
} from "lucide-react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";

const EmployeeDetailsScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [employeeData, setEmployeeData] = useState<any>(null);
  const [attendanceData, setAttendanceData] = useState<any[]>([]);
  const [recentLeaves, setRecentLeaves] = useState<any[]>([]);
  const [recentReimbursements, setRecentReimbursements] = useState<any[]>([]);
  const [recentTasks, setRecentTasks] = useState<any[]>([]);

  const [isAdmin, setIsAdmin] = useState(false);

  const employeeId = (route.params as any)?.employeeId;

  const fetchEmployeeData = async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      const url = employeeId
        ? `http://192.168.0.101:4000/employee/${employeeId}`
        : `http://192.168.0.101:4000/employee/profile`;
      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await response.json();
      if (data.success) {
        setEmployeeData(data.data);
      }
    } catch (error) {
      console.error("Error fetching employee data:", error);
      Alert.alert("Error", "Failed to load employee data");
    }
  };

  const fetchAttendanceData = async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      const attendanceUrl = employeeId
        ? `http://192.168.0.101:4000/attendance/employee/${employeeId}`
        : `http://192.168.0.101:4000/attendance/my`;
      const leaveUrl = employeeId
        ? `http://192.168.0.101:4000/leave/all/${employeeId}`
        : `http://192.168.0.101:4000/leave/`;

      // Fetch attendance data
      const attendanceResponse = await fetch(attendanceUrl, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const attendanceData = await attendanceResponse.json();

      // Fetch leave data
      const leaveResponse = await fetch(leaveUrl, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const leaveData = await leaveResponse.json();

      let combinedData: any[] = [];

      if (attendanceData.success) {
        combinedData = [...attendanceData.data];
      }

      if (leaveData.success) {
        // Generate attendance entries for approved leaves
        leaveData.data.forEach((leave: any) => {
          if (leave.status === "approved") {
            const startDate = new Date(leave.startDate);
            const endDate = new Date(leave.endDate);
            for (
              let d = new Date(startDate);
              d <= endDate;
              d.setDate(d.getDate() + 1)
            ) {
              combinedData.push({
                date: d.toISOString().split("T")[0],
                status: "on_leave",
                leaveType: leave.leaveType,
                day: d.toLocaleDateString(undefined, { weekday: "long" }),
                _id: `leave-${leave._id}-${d.toISOString().split("T")[0]}`,
              });
            }
          }
        });
      }

      // Sort combined data by date in descending order
      const sortedData = combinedData.sort(
        (a: any, b: any) =>
          new Date(b.date || b.checkIn || b.createdAt).getTime() -
          new Date(a.date || a.checkIn || a.createdAt).getTime()
      );

      setAttendanceData(sortedData);
    } catch (error) {
      console.error("Error fetching attendance data:", error);
    }
  };

  const fetchRecentLeaves = async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      const url = employeeId
        ? `http://192.168.0.101:4000/leave/recent/${employeeId}`
        : `http://192.168.0.101:4000/leave/recent`;
      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await response.json();
      if (data.success) {
        setRecentLeaves(data.data);
      }
    } catch (error) {
      console.error("Error fetching recent leaves:", error);
    }
  };

  const fetchReimbursements = async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      const url = employeeId
        ? `http://192.168.0.101:4000/reimburse/employee/${employeeId}`
        : `http://192.168.0.101:4000/reimburse/my`;
      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await response.json();
      if (data.success) {
        setRecentReimbursements(data.data.slice(0, 3));
      }
    } catch (error) {
      console.error("Error fetching reimbursements:", error);
    }
  };

  const fetchTasks = async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      let url = "";
      if (!employeeId) {
        // Viewing own profile
        url = `http://192.168.0.101:4000/tasks/my`;
      } else if (isAdmin) {
        // Admin viewing employee tasks
        url = `http://192.168.0.101:4000/tasks/employee/${employeeId}`;
      } else {
        // Non-admin viewing other employee - no tasks to show
        setRecentTasks([]);
        return;
      }

      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await response.json();
      if (data) {
        setRecentTasks(data.slice(0, 3));
      }
    } catch (error) {
      console.error("Error fetching tasks:", error);
    }
  };

  const loadAllData = async () => {
    setLoading(true);
    await Promise.all([
      fetchEmployeeData(),
      fetchAttendanceData(),
      fetchRecentLeaves(),
      fetchReimbursements(),
      fetchTasks(),
    ]);
    setLoading(false);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadAllData();
    setRefreshing(false);
  };

  const decodeJWT = (token: string) => {
    try {
      const payload = token.split(".")[1];
      const decodedPayload = JSON.parse(atob(payload));
      return decodedPayload;
    } catch (error) {
      console.error("Error decoding JWT:", error);
      return null;
    }
  };

  const checkUserRole = async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      if (token) {
        const decoded = decodeJWT(token);
        if (
          decoded &&
          (decoded.role === "admin" || decoded.role === "superadmin")
        ) {
          setIsAdmin(true);
        }
      }
    } catch (error) {
      console.error("Error checking user role:", error);
    }
  };

  useEffect(() => {
    const initialize = async () => {
      await checkUserRole();
      await loadAllData();
    };
    initialize();
  }, []);

  const handleSave = () => {
    setIsEditing(false);
  };

  const handleInputChange = (field: string, value: string) => {
    setEmployeeData((prev: any) => ({
      ...prev,
      [field]: value,
    }));
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "present":
        return "#34D399";
      case "late":
        return "#FBBF24";
      case "absent":
        return "#F87171";
      case "on_leave":
        return "#8B5CF6";
      default:
        return "#9CA3AF";
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case "present":
        return "Present";
      case "late":
        return "Late";
      case "absent":
        return "Absent";
      case "on_leave":
        return "On Leave";
      default:
        return "Unknown";
    }
  };

  const infoFields: {
    icon: any;
    field: string;
    label: string;
    keyboardType?: KeyboardTypeOptions;
  }[] = [
    { icon: Building, field: "department", label: "Department" },
    {
      icon: Mail,
      field: "email",
      label: "Email",
      keyboardType: "email-address",
    },
    { icon: Phone, field: "phone", label: "Phone", keyboardType: "phone-pad" },
    { icon: MapPin, field: "address", label: "Address" },
  ];

  const formatDateReadable = (iso?: string) => {
    if (!iso) return "-";
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, {
      weekday: "short",
      day: "numeric",
      month: "short",
    });
  };

  const formatTimeOnly = (timeStr?: string) => {
    if (!timeStr) return "-";
    // If it's already a time string like "HH:MM:SS", format it directly
    if (timeStr.includes(":")) {
      const [hours, minutes] = timeStr.split(":");
      const h = parseInt(hours, 10);
      const m = parseInt(minutes, 10);
      const ampm = h >= 12 ? "pm" : "am";
      const formattedHours = h % 12 || 12;
      const formattedMinutes = m.toString().padStart(2, "0");
      return `${formattedHours}:${formattedMinutes} ${ampm}`;
    }
    // If it's an ISO string, parse it
    const d = new Date(timeStr);
    if (isNaN(d.getTime())) return "-";
    return d.toLocaleTimeString(undefined, {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatDuration = (inTime?: string, outTime?: string) => {
    if (!inTime || !outTime) return "-";
    const inD = new Date(`1970-01-01T${inTime}`);
    const outD = new Date(`1970-01-01T${outTime}`);
    if (isNaN(inD.getTime()) || isNaN(outD.getTime())) return "-";
    const diff = Math.max(0, outD.getTime() - inD.getTime());
    const totalMinutes = Math.round(diff / 60000);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
  };

  const formatTotalHours = (hours?: number) => {
    if (!hours || hours <= 0) return "-";
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    if (h > 0) return `${h}h ${m}m`;
    return `${m}m`;
  };

  const renderStatCard = (
    title: string,
    taken: number,
    balance: number,
    total: number
  ) => (
    <View
      style={{
        backgroundColor: "white",
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 3,
      }}
    >
      <Text
        style={{
          fontWeight: "700",
          fontSize: 16,
          color: "#374151",
          marginBottom: 12,
        }}
      >
        {title}
      </Text>
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-around",
          alignItems: "center",
        }}
      >
        <View style={{ alignItems: "center" }}>
          <Text style={{ fontSize: 24, fontWeight: "700", color: "#3B82F6" }}>
            {taken}
          </Text>
          <Text style={{ fontSize: 12, color: "#6B7280" }}>Taken</Text>
        </View>
        <View style={{ width: 1, height: 40, backgroundColor: "#E5E7EB" }} />
        <View style={{ alignItems: "center" }}>
          <Text style={{ fontSize: 24, fontWeight: "700", color: "#10B981" }}>
            {balance}
          </Text>
          <Text style={{ fontSize: 12, color: "#6B7280" }}>Balance</Text>
        </View>
        <View style={{ width: 1, height: 40, backgroundColor: "#E5E7EB" }} />
        <View style={{ alignItems: "center" }}>
          <Text style={{ fontSize: 24, fontWeight: "700", color: "#374151" }}>
            {total}
          </Text>
          <Text style={{ fontSize: 12, color: "#6B7280" }}>Total</Text>
        </View>
      </View>
    </View>
  );

  const renderLeaveItem = (item: any) => {
    const statusColors = {
      approved: "#10B981",
      pending: "#FBBF24",
      rejected: "#EF4444",
    } as const;
    const statusKey = (item.status || "")
      .toString()
      .toLowerCase() as keyof typeof statusColors;
    const statusColor = statusColors[statusKey] ?? "#6B7280";
    return (
      <View
        style={{
          backgroundColor: "white",
          borderRadius: 10,
          padding: 14,
          marginBottom: 10,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.06,
          shadowRadius: 4,
          elevation: 1,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            marginBottom: 6,
          }}
        >
          <Text style={{ fontWeight: "600", color: "#374151", fontSize: 14 }}>
            {item.leaveType || "Leave"}
          </Text>
          <Text style={{ fontWeight: "700", color: statusColor }}>
            {item.status}
          </Text>
        </View>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <Text style={{ color: "#6B7280", fontSize: 12 }}>
            {item.startDate
              ? new Date(item.startDate).toLocaleDateString()
              : "-"}{" "}
            - {item.endDate ? new Date(item.endDate).toLocaleDateString() : "-"}
          </Text>
          <Text style={{ fontWeight: "600", fontSize: 14 }}>
            {item.days || 0} days
          </Text>
        </View>
      </View>
    );
  };

  const renderReimbursementItem = (item: any) => {
    const statusColors = {
      approved: "#10B981",
      pending: "#FBBF24",
      rejected: "#EF4444",
    } as const;
    const statusKey = (item.status || "")
      .toString()
      .toLowerCase() as keyof typeof statusColors;
    const statusColor = statusColors[statusKey] ?? "#6B7280";
    return (
      <View
        style={{
          backgroundColor: "white",
          borderRadius: 10,
          padding: 14,
          marginBottom: 10,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.06,
          shadowRadius: 4,
          elevation: 1,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            marginBottom: 6,
          }}
        >
          <Text style={{ fontWeight: "600", color: "#374151", fontSize: 14 }}>
            {item.title || item.reimburseType || "Reimbursement"}
          </Text>
          <Text style={{ fontWeight: "700", color: statusColor }}>
            {item.status}
          </Text>
        </View>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <Text style={{ color: "#6B7280", fontSize: 12 }}>
            {item.createdAt
              ? new Date(item.createdAt).toLocaleDateString()
              : item.startDate
                ? new Date(item.startDate).toLocaleDateString()
                : "-"}
          </Text>
          <Text style={{ fontWeight: "600", fontSize: 14 }}>
            ₹{item.totalAmount ?? item.grandTotal ?? item.amount ?? "0"}
          </Text>
        </View>
      </View>
    );
  };

  const renderReportItem = (item: any) => {
    const statusColor = "#10B981";
    return (
      <View
        style={{
          backgroundColor: "white",
          borderRadius: 10,
          padding: 14,
          marginBottom: 10,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.06,
          shadowRadius: 4,
          elevation: 1,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            marginBottom: 6,
          }}
        >
          <Text style={{ fontWeight: "600", color: "#374151", fontSize: 14 }}>
            {item.date
              ? new Date(item.date).toLocaleDateString()
              : item.createdAt
                ? new Date(item.createdAt).toLocaleDateString()
                : "-"}
          </Text>
          <Text
            style={{
              fontWeight: "700",
              color: statusColor,
            }}
          >
            Submitted
          </Text>
        </View>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <Text style={{ color: "#6B7280", fontSize: 12 }}>Hours Worked</Text>
          <Text style={{ fontWeight: "600", fontSize: 14 }}>
            {item.hoursWorked ?? item.hours ?? 0} hrs
          </Text>
        </View>
      </View>
    );
  };

  const renderTaskItem = (item: any) => {
    const statusColors = {
      pending: "#FBBF24",
      in_progress: "#3B82F6",
      completed: "#10B981",
      cancelled: "#EF4444",
    } as const;
    const statusKey = (item.status || "")
      .toString()
      .toLowerCase() as keyof typeof statusColors;
    const statusColor = statusColors[statusKey] ?? "#6B7280";
    return (
      <View
        style={{
          backgroundColor: "white",
          borderRadius: 10,
          padding: 14,
          marginBottom: 10,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.06,
          shadowRadius: 4,
          elevation: 1,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            marginBottom: 6,
          }}
        >
          <Text style={{ fontWeight: "600", color: "#374151", fontSize: 14 }}>
            {item.title || "Task"}
          </Text>
          <Text style={{ fontWeight: "700", color: statusColor }}>
            {item.status}
          </Text>
        </View>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <Text style={{ color: "#6B7280", fontSize: 12 }}>
            {item.createdAt
              ? new Date(item.createdAt).toLocaleDateString()
              : item.dueDate
                ? new Date(item.dueDate).toLocaleDateString()
                : "-"}
          </Text>
          <Text style={{ fontWeight: "600", fontSize: 14 }}>
            {item.priority || "Normal"}
          </Text>
        </View>
      </View>
    );
  };

  const renderAttendanceItem = ({ item }: { item: any }) => {
    const bgColor = getStatusColor(item.status);
    const displayDate = formatDateReadable(
      item.date || item.checkInTime || item.createdAt
    );
    const checkIn =
      item.checkInTime || item.checkIn || item.inTime || item.check_in;
    const checkOut =
      item.checkOutTime || item.checkOut || item.outTime || item.check_out;
    const totalHours = item.totalHours
      ? formatTotalHours(item.totalHours)
      : formatDuration(checkIn, checkOut);
    return (
      <View
        style={{
          backgroundColor: "white",
          borderRadius: 16,
          paddingVertical: 20,
          paddingHorizontal: 16,
          marginBottom: 16,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.06,
          shadowRadius: 8,
          elevation: 3,
          borderLeftWidth: 6,
          borderLeftColor: bgColor,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "flex-start",
            marginBottom: 12,
          }}
        >
          <View style={{ flex: 0.4 }}>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <CalendarDays size={16} color="#6B7280" />
              <Text
                style={{
                  marginLeft: 8,
                  fontWeight: "700",
                  color: "#111827",
                  fontSize: 14,
                }}
              >
                {displayDate}
              </Text>
            </View>
            {/* <Text style={{ marginTop: 4, color: "#6B7280", fontSize: 12 }}>
              {item.day ||
                new Date(
                  item.date || item.checkInTime || item.createdAt
                ).toLocaleDateString(undefined, { weekday: "long" })}
            </Text> */}
          </View>

          <View
            style={{
              flex: 0.3,
              alignItems: "flex-start",
              flexDirection: "row",
            }}
          >
            <View
              style={{
                width: 10,
                height: 10,
                borderRadius: 7,
                backgroundColor: getStatusColor(item.status),
                marginBottom: 6,
              }}
            />
            <Text
              style={{
                fontSize: 14,
                fontWeight: "600",
                color: "#374151",
                marginLeft: 6,
                marginTop: -4,
              }}
            >
              {getStatusText(item.status)}
            </Text>
          </View>
        </View>

        <View
          style={
            {
              flexDirection: "column",
              justifyContent: "center",
              alignItems: "start",
            } as any
          }
        >
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <Clock size={16} color="#6B7280" />
            <Text
              style={{
                marginLeft: 8,
                fontWeight: "600",
                color: "#111827",
                fontSize: 14,
              }}
            >
              In: {formatTimeOnly(checkIn)}
            </Text>
          </View>

          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <Clock size={16} color="#6B7280" />
            <Text
              style={{
                marginLeft: 8,
                fontWeight: "600",
                color: "#111827",
                fontSize: 14,
              }}
            >
              Out: {formatTimeOnly(checkOut)}
            </Text>
          </View>

          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <Clock size={16} color="#6B7280" />
            <Text
              style={{
                fontSize: 12,
                color: "#6B7280",
                marginLeft: 8,
                fontWeight: "800",
              }}
            >
              Total:
            </Text>
            <Text
              style={{
                fontWeight: "500",
                color: "#374151",
                fontSize: 14,
                marginLeft: 4,
              }}
            >
              {totalHours}
            </Text>
          </View>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "#F9FAFB",
        }}
      >
        <ActivityIndicator size="large" color="#3B82F6" />
        <Text style={{ marginTop: 16, color: "#6B7280" }}>
          Loading employee details...
        </Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#F3F6F9" }}>
      <View
        style={{
          backgroundColor: "white",
          paddingTop: 48,
          paddingBottom: 16,
          paddingHorizontal: 20,
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 3 },
          shadowOpacity: 0.06,
          shadowRadius: 6,
          elevation: 3,
          borderBottomWidth: 1,
          borderBottomColor: "#E5E7EB",
        }}
      >
        <TouchableOpacity
          style={{ flexDirection: "row", alignItems: "center" }}
          onPress={() => navigation.goBack()}
        >
          <ArrowLeft size={26} color="#3B82F6" />
          <Text
            style={{
              color: "#3B82F6",
              fontWeight: "600",
              marginLeft: 6,
              fontSize: 16,
            }}
          >
            Back
          </Text>
        </TouchableOpacity>

        <Text style={{ fontSize: 22, fontWeight: "700", color: "#111827" }}>
          Employee Details
        </Text>

        <TouchableOpacity
          style={{
            backgroundColor: "#3B82F6",
            borderRadius: 24,
            padding: 10,
            justifyContent: "center",
            alignItems: "center",
            width: 44,
            height: 44,
          }}
          onPress={() => setIsEditing(!isEditing)}
        >
          {isEditing ? (
            <Save size={22} color="white" />
          ) : (
            <Edit3 size={22} color="white" />
          )}
        </TouchableOpacity>
      </View>

      <ScrollView
        style={{ flex: 1, paddingHorizontal: 20, paddingVertical: 20 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View
          style={{
            backgroundColor: "white",
            borderRadius: 20,
            padding: 24,
            alignItems: "center",
            marginBottom: 20,
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.08,
            shadowRadius: 12,
            elevation: 6,
          }}
        >
          <Image
            source={{
              uri: employeeData?.profilePicture
                ? `http://192.168.0.101:4000/${employeeData.profilePicture}`
                : "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=900&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8M3x8dXNlcnxlbnwwfHwwfHx8MA%3D%3D",
            }}
            style={{
              width: 110,
              height: 110,
              borderRadius: 55,
              marginBottom: 14,
              borderWidth: 2,
              borderColor: "#3B82F6",
            }}
          />
          {isEditing ? (
            <TextInput
              style={{
                fontSize: 24,
                fontWeight: "700",
                color: "#111827",
                width: "100%",
                textAlign: "center",
                borderBottomWidth: 2,
                borderBottomColor: "#3B82F6",
                marginBottom: 8,
                paddingVertical: 4,
              }}
              value={employeeData?.name}
              onChangeText={(text) => handleInputChange("name", text)}
              placeholder="Name"
              placeholderTextColor="#9CA3AF"
            />
          ) : (
            <Text
              style={{
                fontSize: 24,
                fontWeight: "700",
                color: "#111827",
                marginBottom: 6,
              }}
            >
              {employeeData?.name || "Loading..."}
            </Text>
          )}

          {isEditing ? (
            <TextInput
              style={{
                fontSize: 16,
                color: "#6B7280",
                width: "100%",
                textAlign: "center",
                borderBottomWidth: 1,
                borderBottomColor: "#D1D5DB",
                paddingVertical: 2,
              }}
              value={employeeData?.position}
              onChangeText={(text) => handleInputChange("position", text)}
              placeholder="Position"
              placeholderTextColor="#D1D5DB"
            />
          ) : (
            <Text style={{ fontSize: 16, color: "#6B7280" }}>
              {employeeData?.position || "Loading..."}
            </Text>
          )}

          <View
            style={{
              marginTop: 20,
              width: "100%",
              borderTopWidth: 1,
              borderTopColor: "#E5E7EB",
              paddingTop: 16,
            }}
          >
            {infoFields.map(({ icon: Icon, field, label, keyboardType }) => (
              <View
                key={field}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  marginBottom: 12,
                }}
              >
                <Icon size={18} color="#6B7280" style={{ marginRight: 12 }} />
                {isEditing ? (
                  <TextInput
                    style={{
                      flex: 1,
                      fontSize: 15,
                      color: "#374151",
                      borderBottomWidth: 1,
                      borderBottomColor: "#D1D5DB",
                      paddingVertical: 4,
                    }}
                    value={(employeeData as any)?.[field]}
                    onChangeText={(text) => handleInputChange(field, text)}
                    keyboardType={keyboardType}
                    placeholder={label}
                    placeholderTextColor="#9CA3AF"
                  />
                ) : (
                  <Text
                    style={{ fontSize: 15, color: "#374151", flexShrink: 1 }}
                  >
                    {(employeeData as any)?.[field] || "Loading..."}
                  </Text>
                )}
              </View>
            ))}

            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <Calendar size={18} color="#6B7280" style={{ marginRight: 12 }} />
              <Text style={{ fontSize: 15, color: "#374151" }}>
                Joined:{" "}
                {employeeData?.dateOfJoining
                  ? new Date(employeeData.dateOfJoining).toLocaleDateString()
                  : "Loading..."}
              </Text>
            </View>
          </View>
        </View>

        <View style={{ marginBottom: 18 }}>
          <View
            style={{
              backgroundColor: "white",
              borderRadius: 18,
              marginTop: 18,
              padding: 18,
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: 0.06,
              shadowRadius: 15,
              elevation: 6,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 12,
              }}
            >
              <Text
                style={{ fontWeight: "700", fontSize: 18, color: "#111827" }}
              >
                Recent Attendance
              </Text>
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                {isAdmin && (
                  <TouchableOpacity
                    onPress={() =>
                      (navigation as any).navigate("EmployeeAttendanceScreen", {
                        employeeId,
                      })
                    }
                  >
                    <Text
                      style={{
                        color: "#3B82F6",
                        fontWeight: "600",
                        fontSize: 14,
                      }}
                    >
                      View All
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>

            <FlatList
              data={attendanceData.slice(0, 3)}
              renderItem={renderAttendanceItem}
              keyExtractor={(item) =>
                item._id ||
                item.id ||
                String(item.date || item.checkIn || Math.random())
              }
              scrollEnabled={false}
              showsVerticalScrollIndicator={false}
            />
          </View>
        </View>
        <View style={{ marginBottom: 30, marginTop: 14 }}>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 12,
            }}
          >
            <Text style={{ fontSize: 20, fontWeight: "700", color: "#111827" }}>
              Recent Leaves
            </Text>
            {isAdmin && (
              <TouchableOpacity
                onPress={() =>
                  (navigation as any).navigate("EmployeeLeaveScreen", {
                    employeeId,
                  })
                }
              >
                <Text
                  style={{ color: "#3B82F6", fontWeight: "600", fontSize: 14 }}
                >
                  View All
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {recentLeaves.length > 0 ? (
            <FlatList
              data={recentLeaves.slice(0, 3)}
              renderItem={({ item }) => renderLeaveItem(item)}
              keyExtractor={(item) => item._id || item.id || String(item._id)}
              scrollEnabled={false}
            />
          ) : (
            <Text
              style={{ color: "#6B7280", textAlign: "center", padding: 20 }}
            >
              No recent leaves
            </Text>
          )}
        </View>

        <View style={{ marginBottom: 30 }}>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 12,
            }}
          >
            <Text style={{ fontSize: 20, fontWeight: "700", color: "#111827" }}>
              Reimbursements
            </Text>
            <TouchableOpacity>
              <Text
                style={{ color: "#3B82F6", fontWeight: "600", fontSize: 14 }}
              >
                View All
              </Text>
            </TouchableOpacity>
          </View>

          {recentReimbursements.length > 0 ? (
            <FlatList
              data={recentReimbursements}
              renderItem={({ item }) => renderReimbursementItem(item)}
              keyExtractor={(item) => item._id || item.id || String(item._id)}
              scrollEnabled={false}
            />
          ) : (
            <Text
              style={{ color: "#6B7280", textAlign: "center", padding: 20 }}
            >
              No recent reimbursements
            </Text>
          )}
        </View>

        <View style={{ marginBottom: 30 }}>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 12,
            }}
          >
            <Text style={{ fontSize: 20, fontWeight: "700", color: "#111827" }}>
              Recent Tasks
            </Text>
            <TouchableOpacity
              onPress={() =>
                (navigation as any).navigate("EmployeeTaskScreen", {
                  employeeId,
                })
              }
            >
              <Text
                style={{ color: "#3B82F6", fontWeight: "600", fontSize: 14 }}
              >
                View All
              </Text>
            </TouchableOpacity>
          </View>

          {recentTasks.length > 0 ? (
            <FlatList
              data={recentTasks}
              renderItem={({ item }) => renderTaskItem(item)}
              keyExtractor={(item) => item._id || item.id || String(item._id)}
              scrollEnabled={false}
            />
          ) : (
            <Text
              style={{ color: "#6B7280", textAlign: "center", padding: 20 }}
            >
              No recent tasks
            </Text>
          )}
        </View>
      </ScrollView>

      {isEditing && (
        <View
          style={{
            flexDirection: "row",
            padding: 16,
            backgroundColor: "white",
            borderTopWidth: 1,
            borderTopColor: "#E5E7EB",
          }}
        >
          <TouchableOpacity
            style={{
              flex: 1,
              backgroundColor: "#E5E7EB",
              borderRadius: 14,
              paddingVertical: 14,
              marginRight: 12,
              flexDirection: "row",
              justifyContent: "center",
              alignItems: "center",
            }}
            onPress={() => setIsEditing(false)}
          >
            <X size={22} color="#6B7280" />
            <Text
              style={{
                marginLeft: 8,
                color: "#6B7280",
                fontWeight: "600",
                fontSize: 16,
              }}
            >
              Cancel
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={{
              flex: 1,
              backgroundColor: "#3B82F6",
              borderRadius: 14,
              paddingVertical: 14,
              flexDirection: "row",
              justifyContent: "center",
              alignItems: "center",
            }}
            onPress={handleSave}
          >
            <Save size={22} color="white" />
            <Text
              style={{
                marginLeft: 8,
                color: "white",
                fontWeight: "600",
                fontSize: 16,
              }}
            >
              Save Changes
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

export default EmployeeDetailsScreen;
