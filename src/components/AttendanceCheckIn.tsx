import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from "react-native";
import * as Location from "expo-location";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { MapPin } from "lucide-react-native";

const AttendanceCheckIn = ({ employeeId }: { employeeId?: string }) => {
  const [isCheckedIn, setIsCheckedIn] = useState(false);
  const [checkInTime, setCheckInTime] = useState<Date | null>(null);
  const [checkOutTime, setCheckOutTime] = useState<Date | null>(null);
  const [totalHours, setTotalHours] = useState<number | null>(null);
  const [elapsedTime, setElapsedTime] = useState("00:00:00");
  const [location, setLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [address, setAddress] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [todayAttendance, setTodayAttendance] = useState<any>(null);

  const formatTime = (date: Date) => {
    const hours = date.getHours();
    const minutes = date.getMinutes();
    const ampm = hours >= 12 ? "pm" : "am";
    const formattedHours = hours % 12 || 12;
    const formattedMinutes = minutes.toString().padStart(2, "0");
    return `${formattedHours}:${formattedMinutes} ${ampm}`;
  };

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isCheckedIn && checkInTime) {
      timer = setInterval(() => {
        const now = new Date();
        const diff = Math.floor((now.getTime() - checkInTime.getTime()) / 1000);
        const h = Math.floor(diff / 3600)
          .toString()
          .padStart(2, "0");
        const m = Math.floor((diff % 3600) / 60)
          .toString()
          .padStart(2, "0");
        const s = (diff % 60).toString().padStart(2, "0");
        setElapsedTime(`${h}:${m}:${s}`);
      }, 1000);
    } else {
      setElapsedTime("00:00:00");
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isCheckedIn, checkInTime]);

  const fetchTodayAttendance = async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      if (!token) return;

      const response = await fetch(
        "https://employ-trac.onrender.com/attendance/today",
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      const data = await response.json();
      if (data.success && data.data) {
        setTodayAttendance(data.data);
        if (!data.data.checkOutTime) {
          setIsCheckedIn(true);
          // Set checkInTime to the actual date from database with the stored time
          const checkInDate = new Date(data.data.date);
          const [hours, minutes, seconds] = data.data.checkInTime
            .split(":")
            .map(Number);
          checkInDate.setHours(hours, minutes, seconds || 0, 0);
          setCheckInTime(checkInDate);
        } else {
          setIsCheckedIn(false);
          setCheckInTime(null);
        }
        if (data.data.location) {
          setLocation(data.data.location);
          setAddress(data.data.location.address || null);
        }
        if (data.data.checkOutTime) {
          // Set checkOutTime to the actual date from database with the stored time
          const checkOutDate = new Date(data.data.date);
          const [hours, minutes, seconds] = data.data.checkOutTime
            .split(":")
            .map(Number);
          checkOutDate.setHours(hours, minutes, seconds || 0, 0);
          setCheckOutTime(checkOutDate);
        }
      }
    } catch (error) {
      console.error("Error fetching today's attendance:", error);
    }
  };

  useEffect(() => {
    fetchTodayAttendance();
  }, []);

  const handleCheckIn = async () => {
    setLoading(true);
    try {
      const token = await AsyncStorage.getItem("token");
      if (!token) {
        Alert.alert(
          "Error",
          "No authentication token found. Please login again."
        );
        return;
      }

      let locationData: {
        latitude: number;
        longitude: number;
        address?: string;
      } | null = null;
      let addressData = null;

      try {
        let { status } = await Location.requestForegroundPermissionsAsync();
        if (status === "granted") {
          let locationResult = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.High,
          });

          const { latitude, longitude } = locationResult.coords;
          locationData = { latitude, longitude };

          const reverseGeocode = await Location.reverseGeocodeAsync({
            latitude,
            longitude,
          });

          if (reverseGeocode.length > 0) {
            const place = reverseGeocode[0];
            addressData = `${place.name ?? ""}${
              place.street ? ", " + place.street : ""
            }${place.city ? ", " + place.city : ""}${
              place.region ? ", " + place.region : ""
            }${place.postalCode ? ", " + place.postalCode : ""}${
              place.country ? ", " + place.country : ""
            }`.trim();
            locationData.address = addressData;
          }
        }
      } catch (locationError) {
        console.warn("Location error:", locationError);
      }

      const checkInTimeStr = new Date().toTimeString().split(" ")[0]; // HH:MM:SS format

      const response = await fetch(
        "https://employ-trac.onrender.com/attendance/checkin",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            checkInTime: checkInTimeStr,
            location: locationData,
          }),
        }
      );

      const data = await response.json();
      if (data.success) {
        setTodayAttendance(data.data);
        setIsCheckedIn(true);
        setCheckInTime(new Date());
        setLocation(locationData);
        setAddress(addressData);
        Alert.alert("Success", "Checked in successfully!");
      } else {
        Alert.alert("Error", data.message || "Failed to check in");
      }
    } catch (error) {
      console.error("Check-in error:", error);
      Alert.alert("Error", "Failed to check in. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleCheckOut = async () => {
    setLoading(true);
    try {
      const token = await AsyncStorage.getItem("token");
      if (!token) {
        Alert.alert(
          "Error",
          "No authentication token found. Please login again."
        );
        return;
      }

      let locationData: {
        latitude: number;
        longitude: number;
        address?: string;
      } | null = null;
      let addressData = null;

      try {
        let { status } = await Location.requestForegroundPermissionsAsync();
        if (status === "granted") {
          let locationResult = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.High,
          });

          const { latitude, longitude } = locationResult.coords;
          locationData = { latitude, longitude };

          const reverseGeocode = await Location.reverseGeocodeAsync({
            latitude,
            longitude,
          });

          if (reverseGeocode.length > 0) {
            const place = reverseGeocode[0];
            addressData = `${place.name ?? ""}${
              place.street ? ", " + place.street : ""
            }${place.city ? ", " + place.city : ""}${
              place.region ? ", " + place.region : ""
            }${place.postalCode ? ", " + place.postalCode : ""}${
              place.country ? ", " + place.country : ""
            }`.trim();
            locationData.address = addressData;
          }
        }
      } catch (locationError) {
        console.warn("Location error:", locationError);
      }

      const checkOutTimeStr = new Date().toTimeString().split(" ")[0]; // HH:MM:SS format

      const response = await fetch(
        "https://employ-trac.onrender.com/attendance/checkout",
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            checkOutTime: checkOutTimeStr,
            location: locationData,
          }),
        }
      );

      const data = await response.json();
      if (data.success) {
        setTodayAttendance(data.data);
        setIsCheckedIn(false);
        setCheckOutTime(new Date());
        setTotalHours(data.data.totalHours);
        setLocation(null);
        setAddress(null);
        fetchTodayAttendance(); // Refresh the attendance data
        Alert.alert("Success", "Checked out successfully!");
      } else {
        Alert.alert("Error", data.message || "Failed to check out");
      }
    } catch (error) {
      console.error("Check-out error:", error);
      Alert.alert("Error", "Failed to check out. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View className="flex-1 w-full bg-white justify-center items-center px-4 p-4 rounded-2xl shadow-sm">
      <View className="items-center mb-8 w-full max-w-md">
        {isCheckedIn && address && (
          <View className="flex-row items-center mb-2 gap-2">
            <MapPin className="gap-4" size={16} color="#10B981" />

            <Text className="text-gray-400 font-semibold text-sm flex-shrink">
              Location: {address}
            </Text>
          </View>
        )}

        <Text className="text-2xl font-mono font-semibold">
          {elapsedTime} Hrs
        </Text>
        <Text className="text-[#2196F3] text-base border border-[#2196F3] rounded-full px-2 py-1 mt-2">
          09.30 am - 05.30 pm
        </Text>
        {isCheckedIn && checkInTime && (
          <Text className="text-green-600 text-xs font-semibold mt-1">
            Checked in at: {formatTime(checkInTime)}
          </Text>
        )}
        {!isCheckedIn && checkOutTime && (
          <Text className="text-red-600 text-xs font-semibold mt-1">
            Checked out at: {formatTime(checkOutTime)}
          </Text>
        )}
      </View>

      <View className="flex-row justify-between gap-6 w-full max-w-sm">
        <TouchableOpacity
          onPress={handleCheckIn}
          disabled={isCheckedIn || loading}
          className={`flex-1 rounded-full py-4 items-center ${
            isCheckedIn ? "bg-[#9ec9f8]" : "bg-[#2196F3]"
          }`}
        >
          {loading ? (
            <ActivityIndicator size="small" color="white" />
          ) : (
            <Text className="text-white font-semibold text-xl">Check In</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleCheckOut}
          disabled={!isCheckedIn || loading}
          className={`flex-1 rounded-full py-4 items-center ${
            !isCheckedIn ? "bg-[#f99393]" : "bg-[#f44336]"
          }`}
        >
          {loading ? (
            <ActivityIndicator size="small" color="white" />
          ) : (
            <Text className="text-white font-semibold text-xl">Check Out</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default AttendanceCheckIn;
