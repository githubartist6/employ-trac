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

import * as ImagePicker from "expo-image-picker";
import { useNavigation, useRoute } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";

const API_URL = "https://employ-trac.onrender.com";

const EmployeeDetailsScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();

  const [isEditing, setIsEditing] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [employeeData, setEmployeeData] = useState<any>(null);
  const [originalData, setOriginalData] = useState<any>(null);
  const [selectedImage, setSelectedImage] = useState<any>(null);

  const [attendanceData, setAttendanceData] = useState<any[]>([]);
  const [recentLeaves, setRecentLeaves] = useState<any[]>([]);
  const [recentReimbursements, setRecentReimbursements] = useState<any[]>([]);
  const [recentTasks, setRecentTasks] = useState<any[]>([]);

  const employeeId = (route.params as any)?.employeeId;

  // Decode JWT role
  const decodeJWT = (token: string) => {
    try {
      const payload = token.split(".")[1];
      const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
      return JSON.parse(atob(base64));
    } catch (error) {
      console.error("Error decoding JWT:", error);
      return null;
    }
  };

  const checkUserRole = async () => {
    try {
      const token = await AsyncStorage.getItem("token");

      if (!token) {
        setIsAdmin(false);
        return false;
      }

      const decoded = decodeJWT(token);

      const admin =
        decoded?.role === "admin" || decoded?.role === "superadmin";

      setIsAdmin(admin);
      return admin;
    } catch (error) {
      console.error("Error checking user role:", error);
      setIsAdmin(false);
      return false;
    }
  };

  // Fetch employee details
  const fetchEmployeeData = async () => {
    try {
      const token = await AsyncStorage.getItem("token");

      if (!token) {
        Alert.alert("Session Expired", "Please login again.");
        return;
      }

      const url = employeeId
        ? `${API_URL}/employee/${employeeId}`
        : `${API_URL}/employee/profile`;

      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load employee details.");
      }

      setEmployeeData(data.data);
      setOriginalData({ ...data.data });
    } catch (error: any) {
      console.error("Error fetching employee data:", error);
      Alert.alert("Error", error.message || "Failed to load employee data.");
    }
  };

  // Fetch attendance and approved leaves
  const fetchAttendanceData = async () => {
    try {
      const token = await AsyncStorage.getItem("token");

      const attendanceUrl = employeeId
        ? `${API_URL}/attendance/employee/${employeeId}`
        : `${API_URL}/attendance/my`;

      const leaveUrl = employeeId
        ? `${API_URL}/leave/all/${employeeId}`
        : `${API_URL}/leave/`;

      const [attendanceResponse, leaveResponse] = await Promise.all([
        fetch(attendanceUrl, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(leaveUrl, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      const attendanceResult = await attendanceResponse.json();
      const leaveResult = await leaveResponse.json();

      let combinedData: any[] = [];

      if (attendanceResult.success) {
        combinedData = [...(attendanceResult.data || [])];
      }

      if (leaveResult.success) {
        (leaveResult.data || []).forEach((leave: any) => {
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
                day: d.toLocaleDateString(undefined, {
                  weekday: "long",
                }),
                _id: `leave-${leave._id}-${d.toISOString().split("T")[0]}`,
              });
            }
          }
        });
      }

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

  // Fetch recent leaves
  const fetchRecentLeaves = async () => {
    try {
      const token = await AsyncStorage.getItem("token");

      const url = employeeId
        ? `${API_URL}/leave/recent/${employeeId}`
        : `${API_URL}/leave/recent`;

      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await response.json();

      if (data.success) {
        setRecentLeaves(data.data || []);
      }
    } catch (error) {
      console.error("Error fetching recent leaves:", error);
    }
  };

  // Fetch reimbursements
  const fetchReimbursements = async () => {
    try {
      const token = await AsyncStorage.getItem("token");

      const url = employeeId
        ? `${API_URL}/reimburse/employee/${employeeId}`
        : `${API_URL}/reimburse/my`;

      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await response.json();

      if (data.success) {
        setRecentReimbursements((data.data || []).slice(0, 3));
      }
    } catch (error) {
      console.error("Error fetching reimbursements:", error);
    }
  };

  // Fetch tasks
  const fetchTasks = async (adminStatus: boolean) => {
    try {
      const token = await AsyncStorage.getItem("token");

      let url = "";

      if (!employeeId) {
        url = `${API_URL}/tasks/my`;
      } else if (adminStatus) {
        url = `${API_URL}/tasks/employee/${employeeId}`;
      } else {
        setRecentTasks([]);
        return;
      }

      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await response.json();

      if (response.ok) {
        setRecentTasks(Array.isArray(data) ? data.slice(0, 3) : []);
      }
    } catch (error) {
      console.error("Error fetching tasks:", error);
    }
  };

  // Load all screen data
  const loadAllData = async (adminStatus: boolean) => {
    setLoading(true);

    await Promise.all([
      fetchEmployeeData(),
      fetchAttendanceData(),
      fetchRecentLeaves(),
      fetchReimbursements(),
      fetchTasks(adminStatus),
    ]);

    setLoading(false);
  };

  // Initial loading
  useEffect(() => {
    const initialize = async () => {
      const adminStatus = await checkUserRole();
      await loadAllData(adminStatus);
    };

    initialize();
  }, []);

  // Refresh screen
  const onRefresh = async () => {
    setRefreshing(true);

    const adminStatus = await checkUserRole();
    await loadAllData(adminStatus);

    setRefreshing(false);
  };

  // Select profile photo
  const pickProfileImage = async () => {
    if (!isAdmin || !isEditing) return;

    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Permission Required",
          "Please allow gallery access to select a profile picture."
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets.length > 0) {
        setSelectedImage(result.assets[0]);
      }
    } catch (error) {
      console.error("Image picker error:", error);
      Alert.alert("Error", "Unable to select image.");
    }
  };

  // Save employee details
  const handleSave = async () => {
    if (saving) return;

    try {
      if (!isAdmin) {
        Alert.alert(
          "Access Denied",
          "Only Admin or Superadmin can edit employee details."
        );
        return;
      }

      const token = await AsyncStorage.getItem("token");

      if (!token) {
        Alert.alert("Error", "Please login again.");
        return;
      }

      const id = employeeId || employeeData?._id;

      if (!id) {
        Alert.alert("Error", "Employee ID not found.");
        return;
      }

      setSaving(true);

      const formData = new FormData();

      formData.append("name", employeeData?.name || "");
      formData.append("email", employeeData?.email || "");
      formData.append("phone", employeeData?.phone || "");
      formData.append("position", employeeData?.position || "");
      formData.append("department", employeeData?.department || "");
      formData.append("address", employeeData?.address || "");

      if (selectedImage) {
        formData.append(
          "profilePicture",
          {
            uri: selectedImage.uri,
            name: selectedImage.fileName || "profile.jpg",
            type: selectedImage.mimeType || "image/jpeg",
          } as any
        );
      }

      const response = await fetch(`${API_URL}/employee/${id}`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to update employee.");
      }

      setEmployeeData(result.data);
      setOriginalData({ ...result.data });
      setSelectedImage(null);
      setIsEditing(false);

      Alert.alert("Success", "Employee details updated successfully.");
    } catch (error: any) {
      console.error("Save employee error:", error);
      Alert.alert("Error", error.message || "Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  // Cancel editing and restore original values
  const handleCancel = () => {
    if (originalData) {
      setEmployeeData({ ...originalData });
    }

    setSelectedImage(null);
    setIsEditing(false);
  };

  // Update input fields
  const handleInputChange = (field: string, value: string) => {
    setEmployeeData((prev: any) => ({
      ...prev,
      [field]: value,
    }));
  };

  // Profile image URL
  const getProfileImage = () => {
    if (selectedImage?.uri) {
      return selectedImage.uri;
    }

    if (employeeData?.profilePicture) {
      const picture = employeeData.profilePicture;

      if (picture.startsWith("http")) {
        return picture;
      }

      return `${API_URL}/${picture.replace(/^\/+/, "")}`;
    }

    return "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=900&auto=format&fit=crop&q=60";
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
    {
      icon: Phone,
      field: "phone",
      label: "Phone",
      keyboardType: "phone-pad",
    },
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

    if (timeStr.includes(":")) {
      const [hours, minutes] = timeStr.split(":");
      const h = parseInt(hours, 10);
      const m = parseInt(minutes, 10);
      const ampm = h >= 12 ? "pm" : "am";
      const formattedHours = h % 12 || 12;
      const formattedMinutes = m.toString().padStart(2, "0");

      return `${formattedHours}:${formattedMinutes} ${ampm}`;
    }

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
            -{" "}
            {item.endDate
              ? new Date(item.endDate).toLocaleDateString()
              : "-"}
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
                backgroundColor: bgColor,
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
          style={{
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "flex-start",
          }}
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

  if (!employeeData) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "#F9FAFB",
          padding: 20,
        }}
      >
        <Text style={{ color: "#6B7280", marginBottom: 15 }}>
          Employee details could not be loaded.
        </Text>

        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={{
            backgroundColor: "#3B82F6",
            paddingHorizontal: 20,
            paddingVertical: 12,
            borderRadius: 10,
          }}
        >
          <Text style={{ color: "white", fontWeight: "600" }}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#F3F6F9" }}>
      {/* Header */}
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

        {isAdmin ? (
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
            onPress={() => {
              if (!isEditing) {
                setOriginalData({ ...employeeData });
                setSelectedImage(null);
                setIsEditing(true);
              } else {
                handleCancel();
              }
            }}
          >
            {isEditing ? (
              <X size={22} color="white" />
            ) : (
              <Edit3 size={22} color="white" />
            )}
          </TouchableOpacity>
        ) : (
          <View style={{ width: 44, height: 44 }} />
        )}
      </View>

      <ScrollView
        style={{ flex: 1, paddingHorizontal: 20, paddingVertical: 20 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Employee Profile Card */}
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
          <TouchableOpacity
            activeOpacity={isEditing && isAdmin ? 0.7 : 1}
            disabled={!isEditing || !isAdmin}
            onPress={pickProfileImage}
          >
            <Image
              source={{ uri: getProfileImage() }}
              style={{
                width: 110,
                height: 110,
                borderRadius: 55,
                marginBottom: 14,
                borderWidth: 2,
                borderColor: "#3B82F6",
              }}
            />
          </TouchableOpacity>

          {isEditing && isAdmin && (
            <TouchableOpacity
              onPress={pickProfileImage}
              style={{ marginBottom: 10 }}
            >
              <Text
                style={{
                  color: "#3B82F6",
                  fontSize: 13,
                  fontWeight: "600",
                }}
              >
                Change Profile Photo
              </Text>
            </TouchableOpacity>
          )}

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
              value={employeeData?.name || ""}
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
              value={employeeData?.position || ""}
              onChangeText={(text) => handleInputChange("position", text)}
              placeholder="Position"
              placeholderTextColor="#D1D5DB"
            />
          ) : (
            <Text style={{ fontSize: 16, color: "#6B7280" }}>
              {employeeData?.position || "Loading..."}
            </Text>
          )}

          {/* Employee Information */}
          <View
            style={{
              marginTop: 20,
              width: "100%",
              borderTopWidth: 1,
              borderTopColor: "#E5E7EB",
              paddingTop: 16,
            }}
          >
            {infoFields.map(
              ({ icon: Icon, field, label, keyboardType }) => (
                <View
                  key={field}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    marginBottom: 12,
                  }}
                >
                  <Icon
                    size={18}
                    color="#6B7280"
                    style={{ marginRight: 12 }}
                  />

                  {isEditing && isAdmin ? (
                    <TextInput
                      style={{
                        flex: 1,
                        fontSize: 15,
                        color: "#374151",
                        borderBottomWidth: 1,
                        borderBottomColor: "#D1D5DB",
                        paddingVertical: 4,
                      }}
                      value={employeeData?.[field] || ""}
                      onChangeText={(text) =>
                        handleInputChange(field, text)
                      }
                      keyboardType={keyboardType}
                      placeholder={label}
                      placeholderTextColor="#9CA3AF"
                    />
                  ) : (
                    <Text
                      style={{
                        fontSize: 15,
                        color: "#374151",
                        flexShrink: 1,
                      }}
                    >
                      {employeeData?.[field] || "Loading..."}
                    </Text>
                  )}
                </View>
              )
            )}

            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <Calendar
                size={18}
                color="#6B7280"
                style={{ marginRight: 12 }}
              />

              <Text style={{ fontSize: 15, color: "#374151" }}>
                Joined:{" "}
                {employeeData?.dateOfJoining
                  ? new Date(employeeData.dateOfJoining).toLocaleDateString()
                  : "Loading..."}
              </Text>
            </View>
          </View>
        </View>

        {/* Recent Attendance */}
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

              {isAdmin && (
                <TouchableOpacity
                  onPress={() =>
                    (navigation as any).navigate(
                      "EmployeeAttendanceScreen",
                      { employeeId }
                    )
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

        {/* Recent Leaves */}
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

        {/* Reimbursements */}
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
                style={{
                  color: "#3B82F6",
                  fontWeight: "600",
                  fontSize: 14,
                }}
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

        {/* Recent Tasks */}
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
                style={{
                  color: "#3B82F6",
                  fontWeight: "600",
                  fontSize: 14,
                }}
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

      {/* Save and Cancel Buttons */}
      {isEditing && isAdmin && (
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
            onPress={handleCancel}
            disabled={saving}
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
              backgroundColor: saving ? "#93C5FD" : "#3B82F6",
              borderRadius: 14,
              paddingVertical: 14,
              flexDirection: "row",
              justifyContent: "center",
              alignItems: "center",
            }}
            onPress={handleSave}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator size="small" color="white" />
            ) : (
              <Save size={22} color="white" />
            )}

            <Text
              style={{
                marginLeft: 8,
                color: "white",
                fontWeight: "600",
                fontSize: 16,
              }}
            >
              {saving ? "Saving..." : "Save Changes"}
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

export default EmployeeDetailsScreen;