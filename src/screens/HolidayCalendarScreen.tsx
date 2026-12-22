import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from "react-native";
import { Calendar } from "react-native-calendars";
import { SafeAreaView } from "react-native-safe-area-context";

const HolidayCalendarScreen = () => {
  const [selectedDate, setSelectedDate] = useState("");

  // Get current year
  const currentYear = new Date().getFullYear();

  // Define holidays for current year (you can update this logic as needed)
  const holidays = {
    [`${currentYear}-01-01`]: {
      selected: true,
      marked: true,
      selectedColor: "#FF6B6B",
      holidayName: "New Year's Day",
    },
    [`${currentYear}-01-26`]: {
      selected: true,
      marked: true,
      selectedColor: "#FF6B6B",
      holidayName: "Republic Day",
    },
    [`${currentYear}-03-14`]: {
      selected: true,
      marked: true,
      selectedColor: "#FF6B6B",
      holidayName: "Holi",
    },
    [`${currentYear}-03-25`]: {
      selected: true,
      marked: true,
      selectedColor: "#FF6B6B",
      holidayName: "Good Friday",
    },
    [`${currentYear}-04-14`]: {
      selected: true,
      marked: true,
      selectedColor: "#FF6B6B",
      holidayName: "Dr. B.R. Ambedkar Jayanti",
    },
    [`${currentYear}-05-01`]: {
      selected: true,
      marked: true,
      selectedColor: "#FF6B6B",
      holidayName: "Labour Day",
    },
    [`${currentYear}-08-15`]: {
      selected: true,
      marked: true,
      selectedColor: "#FF6B6B",
      holidayName: "Independence Day",
    },
    [`${currentYear}-08-29`]: {
      selected: true,
      marked: true,
      selectedColor: "#FF6B6B",
      holidayName: "Raksha Bandhan",
    },
    [`${currentYear}-09-07`]: {
      selected: true,
      marked: true,
      selectedColor: "#FF6B6B",
      holidayName: "Ganesh Chaturthi",
    },
    [`${currentYear}-10-02`]: {
      selected: true,
      marked: true,
      selectedColor: "#FF6B6B",
      holidayName: "Gandhi Jayanti",
    },
    [`${currentYear}-10-12`]: {
      selected: true,
      marked: true,
      selectedColor: "#FF6B6B",
      holidayName: "Dussehra",
    },
    [`${currentYear}-11-05`]: {
      selected: true,
      marked: true,
      selectedColor: "#FF6B6B",
      holidayName: "Diwali",
    },
    [`${currentYear}-11-14`]: {
      selected: true,
      marked: true,
      selectedColor: "#FF6B6B",
      holidayName: "Children's Day",
    },
    [`${currentYear}-12-25`]: {
      selected: true,
      marked: true,
      selectedColor: "#FF6B6B",
      holidayName: "Christmas Day",
    },
  };

  const onDayPress = (day: any) => {
    setSelectedDate(day.dateString);
  };

  const getHolidayName = (date: string) => {
    return (holidays as any)[date]?.holidayName || "No holiday";
  };

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <ScrollView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Holiday Calendar {currentYear}</Text>
        </View>

        <Calendar
          current={`${currentYear}-01-01`}
          minDate={`${currentYear}-01-01`}
          maxDate={`${currentYear}-12-31`}
          onDayPress={onDayPress}
          markedDates={holidays}
          theme={{
            backgroundColor: "#ffffff",
            calendarBackground: "#ffffff",
            textSectionTitleColor: "#b6c1cd",
            selectedDayBackgroundColor: "#00adf5",
            selectedDayTextColor: "#ffffff",
            todayTextColor: "#00adf5",
            dayTextColor: "#2d4150",
            textDisabledColor: "#d9e1e8",
            dotColor: "#00adf5",
            selectedDotColor: "#ffffff",
            arrowColor: "orange",
            monthTextColor: "blue",
            indicatorColor: "blue",
            textDayFontFamily: "monospace",
            textMonthFontFamily: "monospace",
            textDayHeaderFontFamily: "monospace",
            textDayFontWeight: "300",
            textMonthFontWeight: "bold",
            textDayHeaderFontWeight: "300",
            textDayFontSize: 16,
            textMonthFontSize: 18,
            textDayHeaderFontSize: 14,
          }}
        />

        {selectedDate && (
          <View style={styles.selectedDateContainer}>
            <Text style={styles.selectedDateText}>
              Selected Date: {selectedDate}
            </Text>
            <Text style={styles.holidayText}>
              {getHolidayName(selectedDate)}
            </Text>
          </View>
        )}

        <View style={styles.holidayList}>
          <Text style={styles.listTitle}>Holidays in {currentYear}:</Text>
          {Object.entries(holidays).map(([date, details]) => (
            <TouchableOpacity key={date} style={styles.holidayItem}>
              <Text style={styles.holidayDate}>{date}</Text>
              <Text style={styles.holidayName}>{(details as any).holidayName}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  header: {
    padding: 20,
    backgroundColor: "#007bff",
    alignItems: "center",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#ffffff",
  },
  selectedDateContainer: {
    margin: 20,
    padding: 15,
    backgroundColor: "#ffffff",
    borderRadius: 10,
    elevation: 3,
  },
  selectedDateText: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
  },
  holidayText: {
    fontSize: 16,
    color: "#666",
    marginTop: 5,
  },
  holidayList: {
    margin: 20,
  },
  listTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 10,
  },
  holidayItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    padding: 10,
    backgroundColor: "#ffffff",
    marginBottom: 5,
    borderRadius: 5,
    elevation: 2,
  },
  holidayDate: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#007bff",
  },
  holidayName: {
    fontSize: 16,
    color: "#333",
  },
});

export default HolidayCalendarScreen;
