
import * as TaskManager from "expo-task-manager";
import * as Location from "expo-location";
import AsyncStorage from "@react-native-async-storage/async-storage";

const API_URL = "https://employ-trac.onrender.com";

export const LOCATION_TASK_NAME = "employtrac-background-location";

const TOKEN_KEY = "token";
const ATTENDANCE_KEY = "activeAttendanceId";

async function createAddress(
  latitude: number,
  longitude: number
): Promise<string> {
  try {
    const result = await Location.reverseGeocodeAsync({
      latitude,
      longitude,
    });

    if (!result.length) return "";

    const p = result[0];

    return [
      p.name,
      p.street,
      p.district,
      p.city,
      p.region,
      p.postalCode,
      p.country,
    ]
      .filter(Boolean)
      .filter((value, index, array) => array.indexOf(value) === index)
      .join(", ");
  } catch {
    return "";
  }
}

// Task must be defined at the top level.
if (!TaskManager.isTaskDefined(LOCATION_TASK_NAME)) {
  TaskManager.defineTask(LOCATION_TASK_NAME, async ({ data, error }) => {
    if (error) {
      console.error("Background location task:", error.message);
      return;
    }

    const locations = (data as any)?.locations;

    if (!locations?.length) return;

    try {
      const token = await AsyncStorage.getItem(TOKEN_KEY);
      const attendanceId = await AsyncStorage.getItem(ATTENDANCE_KEY);

      if (!token || !attendanceId) return;

      const position = locations[locations.length - 1];
      const { latitude, longitude, accuracy } = position.coords;

      const address = await createAddress(latitude, longitude);

      await fetch(
        `${API_URL}/attendance/${attendanceId}/location`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            latitude,
            longitude,
            address,
            accuracy,
            capturedAt: new Date(position.timestamp).toISOString(),
          }),
        }
      );
    } catch (err) {
      console.error("Unable to upload background location:", err);
    }
  });
}

export async function requestTrackingPermissions() {
  const foreground =
    await Location.requestForegroundPermissionsAsync();

  if (foreground.status !== "granted") {
    return {
      granted: false,
      message: "Location permission is required to check in.",
    };
  }

  const background =
    await Location.requestBackgroundPermissionsAsync();

  if (background.status !== "granted") {
    return {
      granted: false,
      message:
        "Allow background location access to check in and enable attendance tracking.",
    };
  }

  return { granted: true, message: "" };
}

export async function startBackgroundTracking(
  attendanceId: string
) {
  await AsyncStorage.setItem(ATTENDANCE_KEY, attendanceId);

  const permissions = await Location.getBackgroundPermissionsAsync();

  if (permissions.status !== "granted") {
    throw new Error("Background location permission is not granted");
  }

  const alreadyStarted =
    await Location.hasStartedLocationUpdatesAsync(
      LOCATION_TASK_NAME
    );

  if (alreadyStarted) {
    await Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME);
  }

  await Location.startLocationUpdatesAsync(
    LOCATION_TASK_NAME,
    {
      accuracy: Location.Accuracy.Balanced,
      timeInterval: 10 * 60 * 1000,
      distanceInterval: 0,
      pausesUpdatesAutomatically: false,
      showsBackgroundLocationIndicator: true,

      foregroundService: {
        notificationTitle: "HRMS attendance tracking",
        notificationBody:
          "Your work-session location is being recorded. Tracking stops when you check out.",
        notificationColor: "#6B46FF",
      },
    }
  );
}

export async function stopBackgroundTracking() {
  try {
    const started =
      await Location.hasStartedLocationUpdatesAsync(
        LOCATION_TASK_NAME
      );

    if (started) {
      await Location.stopLocationUpdatesAsync(
        LOCATION_TASK_NAME
      );
    }
  } catch (error) {
    console.error("Unable to stop location tracking:", error);
  }

  await AsyncStorage.removeItem(ATTENDANCE_KEY);
}

export async function resumeBackgroundTracking(
  attendanceId: string
) {
  try {
    const permissions = await Location.getBackgroundPermissionsAsync();

    if (permissions.status !== "granted") return false;

    await startBackgroundTracking(attendanceId);
    return true;
  } catch (error) {
    console.error("Unable to resume tracking:", error);
    return false;
  }
}

