import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  AppState,
  Linking,
  Platform,
} from "react-native";

import Constants from "expo-constants";
import * as Location from "expo-location";
import * as TaskManager from "expo-task-manager";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { AlertTriangle } from "lucide-react-native";

const API_URL = "https://employ-trac.onrender.com";
const LOCATION_TASK_NAME = "HRMS_BACKGROUND_LOCATION";
const LOCATION_QUEUE_KEY = "pendingLocationQueue";
const LOCATION_INTERVAL = 10 * 60 * 1000; // 10 minutes
const AUTO_CHECKOUT_HOUR = 19; // 7:00 PM

const IS_EXPO_GO = Constants.appOwnership === "expo";

interface LocationPayload {
  latitude: number;
  longitude: number;
  address: string;
  accuracy?: number;
  capturedAt: string;
}

interface QueuedLocationItem {
  attendanceId: string;
  location: LocationPayload;
}

const showSettingsAlert = (title: string, message: string) => {
  Alert.alert(title, message, [
    { text: "Cancel", style: "cancel" },
    {
      text: "Open Settings",
      onPress: () => {
        Linking.openSettings().catch(() => {});
      },
    },
  ]);
};

const ensureForegroundPermission = async (): Promise<boolean> => {
  try {
    let permission = await Location.getForegroundPermissionsAsync();

    if (permission.status !== "granted") {
      if (!permission.canAskAgain) {
        showSettingsAlert(
          "Location Permission Required",
          "Attendance ke liye Location permission Settings se allow karein."
        );
        return false;
      }

      permission = await Location.requestForegroundPermissionsAsync();
    }

    if (permission.status !== "granted") {
      if (!permission.canAskAgain) {
        showSettingsAlert(
          "Location Permission Required",
          "Attendance ke liye Location permission Settings se allow karein."
        );
      } else {
        Alert.alert(
          "Location Permission Required",
        );
      }
      return false;
    }

    return true;
  } catch (error) {
    console.error("Foreground permission error:", error);
    return false;
  }
};

const ensureLocationPermissions = async (): Promise<boolean> => {
  try {
    const foregroundGranted = await ensureForegroundPermission();
    if (!foregroundGranted) return false;

    const servicesEnabled = await Location.hasServicesEnabledAsync();
    if (!servicesEnabled) {
      showSettingsAlert(
        "Location is Off",
        "Please phone ki Location/GPS setting ON karein."
      );
      return false;
    }

    return true;
  } catch (error) {
    console.error("Location permission error:", error);
    Alert.alert(
      "Location Error try again",
    );
    return false;
  }
};

const reverseGeocodeSafe = async (
  latitude: number,
  longitude: number
): Promise<string> => {
  try {
    const places = await Location.reverseGeocodeAsync({
      latitude,
      longitude,
    });

    if (places.length > 0) {
      const place = places[0];
      return [
        place.name,
        place.street,
        place.city,
        place.region,
        place.postalCode,
        place.country,
      ]
        .filter(Boolean)
        .join(", ");
    }
  } catch (error) {
    console.warn("Reverse geocoding error:", error);
  }
  return "";
};

const getCurrentLocationData = async (): Promise<LocationPayload> => {
  const permission = await Location.getForegroundPermissionsAsync();
  if (permission.status !== "granted") {
    throw new Error(
      "Location permission required. Please enable it in phone Settings."
    );
  }

  const servicesEnabled = await Location.hasServicesEnabledAsync();
  if (!servicesEnabled) {
    throw new Error("Please phone ki Location/GPS setting ON karein.");
  }

  const result = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.High,
  });

  const { latitude, longitude, accuracy } = result.coords;
  const address = await reverseGeocodeSafe(latitude, longitude);

  return {
    latitude,
    longitude,
    address,
    accuracy: accuracy ?? undefined,
    capturedAt: new Date(result.timestamp).toISOString(),
  };
};

const enqueueLocation = async (
  attendanceId: string,
  location: LocationPayload
) => {
  try {
    const raw = await AsyncStorage.getItem(LOCATION_QUEUE_KEY);
    const queue: QueuedLocationItem[] = raw ? JSON.parse(raw) : [];
    queue.push({ attendanceId, location });
    const trimmed = queue.slice(-50);
    await AsyncStorage.setItem(LOCATION_QUEUE_KEY, JSON.stringify(trimmed));
  } catch (error) {
    console.warn("Queue save error:", error);
  }
};

const stopBackgroundTask = async () => {
  try {
    await AsyncStorage.removeItem("activeAttendanceId");

    if (IS_EXPO_GO) return;

    const started = await Location.hasStartedLocationUpdatesAsync(
      LOCATION_TASK_NAME
    );

    if (started) {
      await Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME);
    }
  } catch (error) {
    console.error("Background task stop error:", error);
  }
};

const flushLocationQueue = async (token: string) => {
  try {
    const raw = await AsyncStorage.getItem(LOCATION_QUEUE_KEY);
    if (!raw) return;

    const queue: QueuedLocationItem[] = JSON.parse(raw);
    if (!Array.isArray(queue) || queue.length === 0) return;

    const remaining: QueuedLocationItem[] = [];

    for (let i = 0; i < queue.length; i++) {
      const item = queue[i];
      try {
        const response = await fetch(`${API_URL}/attendance/location-update`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(item),
        });

        if (response.status === 401) {
          await stopBackgroundTask();
          return;
        }

        if (!response.ok) {
          remaining.push(item);
        }
      } catch {
        remaining.push(...queue.slice(i));
        break;
      }
    }

    if (remaining.length > 0) {
      await AsyncStorage.setItem(LOCATION_QUEUE_KEY, JSON.stringify(remaining));
    } else {
      await AsyncStorage.removeItem(LOCATION_QUEUE_KEY);
    }
  } catch (error) {
    console.warn("Queue flush error:", error);
  }
};

const uploadLocationUpdate = async (
  attendanceId: string,
  locationData: LocationPayload
) => {
  const token = await AsyncStorage.getItem("token");

  if (!token) {
    await stopBackgroundTask();
    return;
  }

  await flushLocationQueue(token);

  try {
    const response = await fetch(`${API_URL}/attendance/location-update`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        attendanceId,
        location: locationData,
      }),
    });

    if (response.status === 401) {
      await stopBackgroundTask();
      return;
    }

    if (!response.ok) {
      await enqueueLocation(attendanceId, locationData);
    }
  } catch {
    await enqueueLocation(attendanceId, locationData);
  }
};

// Only register native TaskManager task outside Expo Go (dev/production builds).
if (!IS_EXPO_GO) {
  TaskManager.defineTask(LOCATION_TASK_NAME, async ({ data, error }) => {
    if (error) {
      console.error("Background location error:", error);
      return;
    }

    const locations = (data as any)?.locations;
    if (!locations || locations.length === 0) return;

    try {
      const token = await AsyncStorage.getItem("token");
      const attendanceId = await AsyncStorage.getItem("activeAttendanceId");

      if (!token || !attendanceId) {
        await stopBackgroundTask();
        return;
      }

      const todayResponse = await fetch(`${API_URL}/attendance/today`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (todayResponse.status === 401) {
        await stopBackgroundTask();
        return;
      }

      if (!todayResponse.ok) return;

      const todayData = await todayResponse.json();
      const attendance = todayData?.data;

      if (
        !todayData.success ||
        !attendance ||
        attendance._id !== attendanceId ||
        attendance.checkOutTime ||
        attendance.trackingActive === false
      ) {
        await stopBackgroundTask();
        return;
      }

      const latestLocation = locations[locations.length - 1];
      const { latitude, longitude, accuracy } = latestLocation.coords;
      const address = await reverseGeocodeSafe(latitude, longitude);

      await uploadLocationUpdate(attendanceId, {
        latitude,
        longitude,
        address,
        accuracy: accuracy ?? undefined,
        capturedAt: new Date(latestLocation.timestamp).toISOString(),
      });
    } catch (err) {
      console.error("Background location upload error:", err);
    }
  });
}

const startBackgroundLocationTracking = async (
  attendanceId: string
): Promise<boolean> => {
  await AsyncStorage.setItem("activeAttendanceId", attendanceId);

  // Expo Go does not support Android background location task.
  if (IS_EXPO_GO) {
    return false;
  }

  const foreground = await Location.getForegroundPermissionsAsync();
  if (foreground.status !== "granted") return false;

  let background = await Location.getBackgroundPermissionsAsync();
  if (background.status !== "granted") {
    try {
      background = await Location.requestBackgroundPermissionsAsync();
    } catch {
      return false;
    }
  }

  if (background.status !== "granted") return false;

  const servicesEnabled = await Location.hasServicesEnabledAsync();
  if (!servicesEnabled) return false;

  const alreadyStarted = await Location.hasStartedLocationUpdatesAsync(
    LOCATION_TASK_NAME
  );
  if (alreadyStarted) return true;

  try {
    await Location.startLocationUpdatesAsync(LOCATION_TASK_NAME, {
      accuracy: Location.Accuracy.High,
      timeInterval: LOCATION_INTERVAL,
      distanceInterval: 0,
      deferredUpdatesInterval: LOCATION_INTERVAL,
      pausesUpdatesAutomatically: false,
      showsBackgroundLocationIndicator: true,
      activityType: Location.ActivityType.OtherNavigation,
      foregroundService: {
        notificationTitle: "HRMS Location Tracking",
        notificationBody: "Your attendance location tracking is active.",
        notificationColor: "#2196F3",
      },
    });
    return true;
  } catch (error) {
    await AsyncStorage.removeItem("activeAttendanceId");
    console.warn("Background tracking start error:", error);
    return false;
  }
};

const stopBackgroundLocationTracking = async () => {
  await stopBackgroundTask();
};

const AttendanceCheckIn = ({ employeeId }: { employeeId?: string }) => {
  const [initializing, setInitializing] = useState(true);
  const [isCheckedIn, setIsCheckedIn] = useState(false);
  const [isTodayCompleted, setIsTodayCompleted] = useState(false);
  const [gpsOffWarning, setGpsOffWarning] = useState(false);

  const [checkInTime, setCheckInTime] = useState<Date | null>(null);
  const [checkOutTime, setCheckOutTime] = useState<Date | null>(null);
  const [totalHours, setTotalHours] = useState<number | null>(null);
  const [elapsedTime, setElapsedTime] = useState("00:00:00");

  const [actionLoading, setActionLoading] = useState<
    "checkin" | "checkout" | null
  >(null);
  const [todayAttendance, setTodayAttendance] = useState<any>(null);

  const foregroundIntervalRef = useRef<ReturnType<typeof setInterval> | null>(
    null
  );
  const autoCheckoutTriggeredRef = useRef(false);

  const formatTime = (date: Date) => {
    const hours = date.getHours();
    const minutes = date.getMinutes();
    const ampm = hours >= 12 ? "pm" : "am";
    const formattedHours = hours % 12 || 12;
    const formattedMinutes = minutes.toString().padStart(2, "0");
    return `${formattedHours}:${formattedMinutes} ${ampm}`;
  };

  const createAttendanceDate = (
    attendanceDate: string,
    timeString: string
  ) => {
    const date = new Date(attendanceDate);
    const [hours, minutes, seconds] = timeString.split(":").map(Number);

    return new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      hours || 0,
      minutes || 0,
      seconds || 0,
      0
    );
  };

  const checkGpsStatus = useCallback(async (checkedInState: boolean) => {
    if (!checkedInState) {
      setGpsOffWarning(false);
      return;
    }

    try {
      const enabled = await Location.hasServicesEnabledAsync();
      setGpsOffWarning(!enabled);
    } catch {
      setGpsOffWarning(false);
    }
  }, []);

  useEffect(() => {
    const requestStartupPermissions = async () => {
      try {
        const fg = await Location.getForegroundPermissionsAsync();
        if (fg.status !== "granted" && fg.canAskAgain) {
          await Location.requestForegroundPermissionsAsync();
        }

        if (!IS_EXPO_GO) {
          const updatedFg = await Location.getForegroundPermissionsAsync();
          if (updatedFg.status === "granted") {
            const bg = await Location.getBackgroundPermissionsAsync();
            if (bg.status !== "granted" && bg.canAskAgain) {
              await Location.requestBackgroundPermissionsAsync().catch(() => {});
            }
          }
        }
      } catch (error) {
        console.warn("Startup permission check error:", error);
      }
    };

    requestStartupPermissions();
  }, []);

  useEffect(() => {
    if (isCheckedIn && todayAttendance?._id) {
      if (foregroundIntervalRef.current) {
        clearInterval(foregroundIntervalRef.current);
      }

      foregroundIntervalRef.current = setInterval(async () => {
        try {
          const servicesEnabled = await Location.hasServicesEnabledAsync();
          setGpsOffWarning(!servicesEnabled);
          if (!servicesEnabled) return;

          const currentLoc = await getCurrentLocationData();
          await uploadLocationUpdate(todayAttendance._id, currentLoc);
        } catch (err) {
          console.warn("Foreground location tick error:", err);
        }
      }, LOCATION_INTERVAL);
    } else if (foregroundIntervalRef.current) {
      clearInterval(foregroundIntervalRef.current);
      foregroundIntervalRef.current = null;
    }

    return () => {
      if (foregroundIntervalRef.current) {
        clearInterval(foregroundIntervalRef.current);
        foregroundIntervalRef.current = null;
      }
    };
  }, [isCheckedIn, todayAttendance?._id]);

  const executeCheckOut = useCallback(async (isAuto = false) => {
    setActionLoading("checkout");

    try {
      const token = await AsyncStorage.getItem("token");
      if (!token) {
        Alert.alert(
          "Error",
          "No authentication token found. Please login again."
        );
        return;
      }

      let locationData: LocationPayload | undefined;
      try {
        locationData = await getCurrentLocationData();
      } catch (locationError: any) {
        if (!isAuto) {
          Alert.alert(
            "Location Required",
            locationError.message || "Location is required for checkout."
          );
          return;
        }
      }

      const checkOutTimeStr = new Date().toTimeString().split(" ")[0];
      const bodyPayload: any = { checkOutTime: checkOutTimeStr };
      if (locationData) {
        bodyPayload.location = locationData;
      }

      const response = await fetch(`${API_URL}/attendance/checkout`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(bodyPayload),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        if (!isAuto) {
          Alert.alert("Error", data.message || "Failed to check out");
        }
        await stopBackgroundLocationTracking();
        return;
      }

      await stopBackgroundLocationTracking();

      setTodayAttendance(data.data);
      setIsCheckedIn(false);
      setIsTodayCompleted(true);
      setGpsOffWarning(false);
      setCheckOutTime(new Date());
      setTotalHours(data.data.totalHours ?? null);
      setCheckInTime(null);

      if (isAuto) {
        Alert.alert(
          "Auto Check-Out",
          "7:00 PM ho chuke hain. Aapki attendance automatically check out kar di gayi hai."
        );
      } else {
        Alert.alert("Success", "Checked out successfully.");
      }
    } catch (error) {
      console.error("Check-out error:", error);
      if (!isAuto) {
        Alert.alert("Error", "Failed to check out. Please try again.");
      }
    } finally {
      setActionLoading(null);
    }
  }, []);

  useEffect(() => {
    let timer: ReturnType<typeof setInterval>;

    if (isCheckedIn && checkInTime) {
      const updateElapsedTime = () => {
        const now = new Date();

        if (
          now.getHours() >= AUTO_CHECKOUT_HOUR &&
          !autoCheckoutTriggeredRef.current
        ) {
          autoCheckoutTriggeredRef.current = true;
          executeCheckOut(true);
          return;
        }

        const diff = Math.max(
          0,
          Math.floor((now.getTime() - checkInTime.getTime()) / 1000)
        );

        const h = Math.floor(diff / 3600).toString().padStart(2, "0");
        const m = Math.floor((diff % 3600) / 60).toString().padStart(2, "0");
        const s = (diff % 60).toString().padStart(2, "0");

        setElapsedTime(`${h}:${m}:${s}`);
      };

      updateElapsedTime();
      timer = setInterval(updateElapsedTime, 1000);
    } else {
      setElapsedTime("00:00:00");
    }

    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isCheckedIn, checkInTime, executeCheckOut]);

  const fetchTodayAttendance = useCallback(async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      if (!token) {
        await stopBackgroundLocationTracking();
        return;
      }

      await flushLocationQueue(token);

      const response = await fetch(`${API_URL}/attendance/today`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (response.status === 401) {
        await stopBackgroundLocationTracking();
        return;
      }

      if (!response.ok) return;

      const data = await response.json();

      if (!data.success || !data.data) {
        setTodayAttendance(null);
        setIsCheckedIn(false);
        setIsTodayCompleted(false);
        setGpsOffWarning(false);
        setCheckInTime(null);
        setCheckOutTime(null);
        setTotalHours(null);
        await stopBackgroundLocationTracking();
        return;
      }

      const attendance = data.data;
      setTodayAttendance(attendance);

      if (!attendance.checkOutTime && attendance.trackingActive !== false) {
        setIsCheckedIn(true);
        setIsTodayCompleted(false);
        setCheckOutTime(null);

        const checkInDate = createAttendanceDate(
          attendance.date,
          attendance.checkInTime
        );
        setCheckInTime(checkInDate);

        await checkGpsStatus(true);
        await startBackgroundLocationTracking(attendance._id);
      } else {
        setIsCheckedIn(false);
        setIsTodayCompleted(true);
        setGpsOffWarning(false);
        setCheckInTime(null);

        if (attendance.checkOutTime) {
          const checkOutDate = createAttendanceDate(
            attendance.date,
            attendance.checkOutTime
          );
          setCheckOutTime(checkOutDate);
        }

        setTotalHours(attendance.totalHours ?? null);
        await stopBackgroundLocationTracking();
      }
    } catch (error) {
      console.error("Error fetching today's attendance:", error);
    } finally {
      setInitializing(false);
    }
  }, [checkGpsStatus]);

  useEffect(() => {
    fetchTodayAttendance();

    const subscription = AppState.addEventListener("change", (nextAppState) => {
      if (nextAppState === "active") {
        fetchTodayAttendance();
      }
    });

    return () => {
      subscription.remove();
    };
  }, [fetchTodayAttendance]);

  const handleCheckIn = async () => {
    if (actionLoading || isCheckedIn || isTodayCompleted) return;

    setActionLoading("checkin");

    try {
      const token = await AsyncStorage.getItem("token");
      if (!token) {
        Alert.alert(
          "Error",
          "No authentication token found. Please login again."
        );
        return;
      }

      const hasPermission = await ensureLocationPermissions();
      if (!hasPermission) return;

      let locationData: LocationPayload;
      try {
        locationData = await getCurrentLocationData();
      } catch (locationError: any) {
        Alert.alert(
          "Location Required",
          locationError.message || "Bina location ke check-in nahi ho sakta."
        );
        return;
      }

      const checkInTimeStr = new Date().toTimeString().split(" ")[0];

      const response = await fetch(`${API_URL}/attendance/checkin`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          checkInTime: checkInTimeStr,
          location: locationData,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        Alert.alert("Error", data.message || "Failed to check in");
        return;
      }

      autoCheckoutTriggeredRef.current = false;
      setTodayAttendance(data.data);
      setIsCheckedIn(true);
      setIsTodayCompleted(false);
      setGpsOffWarning(false);
      setCheckInTime(new Date());
      setCheckOutTime(null);

      await startBackgroundLocationTracking(data.data._id);

      Alert.alert("Success", "Check in successful.");
    } catch (error) {
      console.error("Check-in error:", error);
      Alert.alert("Error", "Failed to check in. Please try again.");
    } finally {
      setActionLoading(null);
    }
  };

  const handleCheckOut = () => {
    if (actionLoading || !isCheckedIn) return;

    Alert.alert("Confirm Check Out", "Kya aap check out karna chahte hain?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Check Out",
        style: "destructive",
        onPress: () => executeCheckOut(false),
      },
    ]);
  };

  if (initializing) {
    return (
      <View className="flex-1 w-full bg-white justify-center items-center px-4 py-10 rounded-2xl shadow-sm">
        <ActivityIndicator size="small" color="#2196F3" />
        <Text className="text-gray-400 text-xs mt-2">
          Checking attendance...
        </Text>
      </View>
    );
  }

  return (
    <View className="flex-1 w-full bg-white justify-center items-center px-4 p-4 rounded-2xl shadow-sm">
      {isCheckedIn && gpsOffWarning && (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => Linking.openSettings().catch(() => {})}
          className="w-full max-w-md flex-row items-center bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 mb-4 gap-2"
        >
          <AlertTriangle size={16} color="#D97706" />
          <Text className="text-amber-800 text-xs font-medium flex-1">
            GPS off hai. Attendance tracking ke liye Location ON karein.
          </Text>
          <Text className="text-amber-700 text-xs font-bold">Open</Text>
        </TouchableOpacity>
      )}

      <View className="items-center mb-6 w-full max-w-md">
        <Text className="text-2xl font-mono font-semibold">
          {elapsedTime} Hrs
        </Text>

        <Text className="text-[#2196F3] text-base border border-[#2196F3] rounded-full px-3 py-1 mt-2">
          09.30 am - 05.30 pm
        </Text>

        <Text className="text-gray-400 text-xs mt-2">
          Auto check-out at 7:00 PM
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

        {!isCheckedIn &&
          isTodayCompleted &&
          typeof totalHours === "number" && (
            <Text className="text-gray-600 text-xs font-semibold mt-1">
              Total Hours: {totalHours.toFixed(2)} hrs
            </Text>
          )}
      </View>

      <View className="flex-row justify-between gap-6 w-full max-w-sm">
        <TouchableOpacity
          onPress={handleCheckIn}
          disabled={isCheckedIn || isTodayCompleted || actionLoading !== null}
          className={`flex-1 rounded-full py-4 items-center ${
            isCheckedIn || isTodayCompleted ? "bg-[#9ec9f8]" : "bg-[#2196F3]"
          }`}
        >
          {actionLoading === "checkin" ? (
            <ActivityIndicator size="small" color="white" />
          ) : (
            <Text className="text-white font-semibold text-xl">Check In</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleCheckOut}
          disabled={!isCheckedIn || actionLoading !== null}
          className={`flex-1 rounded-full py-4 items-center ${
            !isCheckedIn ? "bg-[#f99393]" : "bg-[#f44336]"
          }`}
        >
          {actionLoading === "checkout" ? (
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