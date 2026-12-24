import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  FlatList,
  Image,
  Alert,
  RefreshControl,
  TextInput,
  Platform,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  Search,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Minus,
} from "lucide-react-native";
import { useNavigation, NavigationProp } from "@react-navigation/native";
import { RootStackParamList } from "../navigation/AppNavigator";

interface AttendanceRecord {
  _id: string;
  employee: {
    _id: string;
    name: string;
    email: string;
    profilePicture?: string;
  };
  date: string;
  checkInTime: string;
  checkOutTime: string;
  location: {
    latitude: number;
    longitude: number;
    address: string;
  };
  totalHours: number;
  status: string;
  createdAt: string;
  updatedAt: string;
}

const AdminAttendanceScreen = () => {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const [attendanceRecords, setAttendanceRecords] = useState<
    AttendanceRecord[]
  >([]);
  const [filteredRecords, setFilteredRecords] = useState<AttendanceRecord[]>(
    []
  );
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [startDate, setStartDate] = useState<Date | undefined>(undefined);
  const [endDate, setEndDate] = useState<Date | undefined>(undefined);
  const [startDateString, setStartDateString] = useState("");
  const [endDateString, setEndDateString] = useState("");
  const [showStartDatePicker, setShowStartDatePicker] = useState(false);
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);

  const fetchAllAttendance = async () => {
    try {
      let url = "https://employ-trac.onrender.com/admin/all-attendance";
      if (startDateString && endDateString) {
        url += `?startDate=${startDateString}&endDate=${endDateString}`;
      }
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(`Status ${res.status}`);
      }
      const body = await res.json();
      if (body && body.success && body.data) {
        setAttendanceRecords(body.data);
        setLoading(false);
        setRefreshing(false);
      } else {
        throw new Error("Invalid response data");
      }
    } catch (error) {
      console.error("Error fetching all attendance records:", error);
      setLoading(false);
      setRefreshing(false);
      Alert.alert("Error", "Failed to fetch attendance records");
    }
  };

  useEffect(() => {
    fetchAllAttendance();
  }, [startDate, endDate]);

  useEffect(() => {
    let filtered = attendanceRecords;

    // Filter by status
    if (activeFilter !== "all") {
      filtered = filtered.filter((record) => record.status === activeFilter);
    }

    // Filter by search query
    if (searchQuery) {
      filtered = filtered.filter(
        (record) =>
          record.employee.name
            .toLowerCase()
            .includes(searchQuery.toLowerCase()) ||
          record.employee.email
            .toLowerCase()
            .includes(searchQuery.toLowerCase())
      );
    }

    setFilteredRecords(filtered);
  }, [attendanceRecords, activeFilter, searchQuery]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchAllAttendance();
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "present":
        return <CheckCircle size={16} color="#10B981" />;
      case "absent":
        return <XCircle size={16} color="#EF4444" />;
      case "late":
        return <AlertTriangle size={16} color="#F59E0B" />;
      case "half-day":
        return <Minus size={16} color="#8B5CF6" />;
      default:
        return <Clock size={16} color="#6B7280" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "present":
        return "#10B981";
      case "absent":
        return "#EF4444";
      case "late":
        return "#F59E0B";
      case "half-day":
        return "#8B5CF6";
      default:
        return "#6B7280";
    }
  };

  const formatTime = (timeString: string) => {
    if (!timeString || timeString === "") return "N/A";
    // If it's already a time string like "HH:MM:SS", parse it
    if (typeof timeString === "string" && timeString.includes(":")) {
      const [hours, minutes] = timeString.split(":").map(Number);
      if (!isNaN(hours) && !isNaN(minutes)) {
        const date = new Date();
        date.setHours(hours, minutes, 0, 0);
        return date.toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        });
      }
    }
    // Fallback for Date objects or other formats
    const date = new Date(timeString);
    if (isNaN(date.getTime())) return "N/A";
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  const renderAttendanceItem = ({ item }: { item: AttendanceRecord }) => (
    <View className="bg-white rounded-2xl p-5 mb-4 shadow-lg border border-gray-100">
      <View className="flex-row items-center justify-between mb-4">
        <View className="flex-row items-center">
          <Image
            source={{
              uri: item.employee.profilePicture
                ? `https://employ-trac.onrender.com/${item.employee.profilePicture}`
                : "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=900&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8M3x8dXNlcnxlbnwwfHwwfHx8MA%3D%3D",
            }}
            className="w-12 h-12 rounded-full"
          />
          <View className="ml-3">
            <Text className="font-semibold text-gray-900 text-lg">
              {item.employee.name}
            </Text>
            <Text className="text-gray-500 text-sm">{item.employee.email}</Text>
          </View>
        </View>
        <View className="flex-row items-center">
          {getStatusIcon(item.status)}
          <Text
            className="ml-1 text-sm font-semibold"
            style={{ color: getStatusColor(item.status) }}
          >
            {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
          </Text>
        </View>
      </View>

      <View className="mb-4">
        <Text className="text-gray-700 font-semibold text-base">
          {new Date(item.date).toDateString()}
        </Text>
        <View className="flex-row items-center mt-2">
          <Clock size={14} color="#6B7280" />
          <Text className="text-gray-500 text-sm ml-1">
            Check-in: {formatTime(item.checkInTime)} • Check-out:{" "}
            {formatTime(item.checkOutTime)}
          </Text>
        </View>
        {item.totalHours && (
          <Text className="text-gray-500 text-sm mt-1">
            Total Hours: {item.totalHours.toFixed(2)}h
          </Text>
        )}
        {item.location?.address && (
          <View className="flex-row items-center mt-1">
            <MapPin size={14} color="#6B7280" />
            <Text className="text-gray-500 text-sm ml-1">
              {item.location.address}
            </Text>
          </View>
        )}
      </View>

      <View className="flex-row justify-between items-center">
        <TouchableOpacity
          className="flex-1 mr-2 border border-blue-100 bg-blue-50 px-4 py-3 rounded-2xl"
          onPress={() => {
            navigation.navigate("AttendanceDetail", { attendanceId: item._id });
          }}
        >
          <Text className="text-blue-600 text-center font-semibold">
            View Details
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const filterButtons = [
    { key: "all", label: "All" },
    { key: "present", label: "Present" },
    { key: "absent", label: "Absent" },
    { key: "late", label: "Late" },
    { key: "half-day", label: "Half-day" },
  ];

  return (
    <View className="flex-1 bg-gray-50">
      {/* Header */}
      <View className="bg-white pt-12 pb-4 px-4 shadow-sm">
        <View className="flex-row items-center mb-4">
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            className="mr-3"
          >
            <ArrowLeft size={24} color="#2196F3" />
          </TouchableOpacity>
          <Text className="text-2xl font-bold text-gray-800">
            Attendance Records
          </Text>
        </View>

        {/* Search Bar */}
        <View className="relative mb-4">
          <TextInput
            className="bg-gray-50 border border-gray-200 rounded-xl pl-12 pr-4 py-3 text-gray-700 text-base"
            placeholder="Search by employee name or email..."
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          <View className="absolute left-4 top-3.5">
            <Search size={20} color="#9CA3AF" />
          </View>
        </View>

        {/* Date Filters */}
        <View className="flex-row mb-4">
          <TouchableOpacity
            className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 mr-2 flex-row items-center"
            onPress={() => setShowStartDatePicker(true)}
          >
            <Calendar size={20} color="#9CA3AF" />
            <Text className="ml-2 text-gray-700 text-base">
              {startDateString || "Start Date"}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 flex-row items-center"
            onPress={() => setShowEndDatePicker(true)}
          >
            <Calendar size={20} color="#9CA3AF" />
            <Text className="ml-2 text-gray-700 text-base">
              {endDateString || "End Date"}
            </Text>
          </TouchableOpacity>
        </View>

        {showStartDatePicker && (
          <DateTimePicker
            value={startDate || new Date()}
            mode="date"
            display={Platform.OS === "ios" ? "spinner" : "default"}
            onChange={(event, selectedDate) => {
              setShowStartDatePicker(false);
              if (selectedDate) {
                setStartDate(selectedDate);
                setStartDateString(selectedDate.toISOString().split("T")[0]);
              }
            }}
          />
        )}

        {showEndDatePicker && (
          <DateTimePicker
            value={endDate || new Date()}
            mode="date"
            display={Platform.OS === "ios" ? "spinner" : "default"}
            onChange={(event, selectedDate) => {
              setShowEndDatePicker(false);
              if (selectedDate) {
                setEndDate(selectedDate);
                setEndDateString(selectedDate.toISOString().split("T")[0]);
              }
            }}
          />
        )}

        {/* Status Filters */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="mb-2"
        >
          <View className="flex-row">
            {filterButtons.map((filter) => (
              <TouchableOpacity
                key={filter.key}
                className={`mr-2 px-4 py-2 rounded-full ${
                  activeFilter === filter.key ? "bg-blue-500" : "bg-gray-200"
                }`}
                onPress={() => setActiveFilter(filter.key)}
              >
                <Text
                  className={`${activeFilter === filter.key ? "text-white" : "text-gray-700"}`}
                >
                  {filter.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </View>

      <ScrollView
        className="flex-1 px-4 py-4"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {loading ? (
          <View className="flex-1 justify-center items-center py-10">
            <Text className="text-gray-500">Loading attendance records...</Text>
          </View>
        ) : filteredRecords.length === 0 ? (
          <View className="flex-1 justify-center items-center py-10">
            <Text className="text-gray-500">No attendance records found</Text>
          </View>
        ) : (
          <FlatList
            data={filteredRecords}
            renderItem={renderAttendanceItem}
            keyExtractor={(item) => item._id}
            scrollEnabled={false}
            showsVerticalScrollIndicator={false}
          />
        )}
      </ScrollView>
    </View>
  );
};

export default AdminAttendanceScreen;
