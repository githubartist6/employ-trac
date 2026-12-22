import React from "react";
import { View, StyleSheet } from "react-native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import {
  Home,
  CalendarDays,
  ClipboardList,
  Ticket,
  Layers,
} from "lucide-react-native";
import EmployeeDashboardScreen from "../screens/EmployeeDashboardScreen";
import LeaveScreen from "../screens/LeaveScreen";
import ReimburseScreen from "../screens/ReimburseScreen";
import SettingsScreen from "../screens/SettingsScreen";
import TaskScreen from "../screens/TaskScreen";

const Tab = createBottomTabNavigator();

interface TabIconProps {
  IconComponent: React.ComponentType<{
    color: string;
    size: number;
    strokeWidth: number;
  }>;
  color: string;
  focused: boolean;
}

const TabIcon = ({ IconComponent, color, focused }: TabIconProps) => (
  <View style={styles.iconContainer}>
    <IconComponent color={color} size={24} strokeWidth={focused ? 2.5 : 2} />
    {focused && <View style={styles.activeIndicator} />}
  </View>
);

const BottomTabNavigator = () => {
  return (
    <Tab.Navigator
      initialRouteName="Dashboard"
      screenOptions={{
        tabBarShowLabel: false, // Removed labels as per UI design
        tabBarActiveTintColor: "#55a7fa",
        tabBarInactiveTintColor: "#666666",
        tabBarStyle: {
          backgroundColor: "#f7f9fa", // Dark theme background
          borderTopWidth: 0,
          height: 60,
          paddingBottom: 10,
        },
        headerShown: false,
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={EmployeeDashboardScreen}
        options={{
          tabBarIcon: ({ color, focused }) => (
            <TabIcon IconComponent={Home} color={color} focused={focused} />
          ),
        }}
      />
      <Tab.Screen
        name="Leave"
        component={LeaveScreen}
        options={{
          tabBarIcon: ({ color, focused }) => (
            <TabIcon
              IconComponent={CalendarDays}
              color={color}
              focused={focused}
            />
          ),
        }}
      />
      <Tab.Screen
        name="TaskScreen"
        component={TaskScreen}
        options={{
          tabBarIcon: ({ color, focused }) => (
            <TabIcon
              IconComponent={ClipboardList}
              color={color}
              focused={focused}
            />
          ),
        }}
      />
      <Tab.Screen
        name="Reimburse"
        component={ReimburseScreen}
        options={{
          tabBarIcon: ({ color, focused }) => (
            <TabIcon IconComponent={Ticket} color={color} focused={focused} />
          ),
        }}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          tabBarIcon: ({ color, focused }) => (
            <TabIcon IconComponent={Layers} color={color} focused={focused} />
          ),
        }}
      />
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  iconContainer: {
    alignItems: "center",
    justifyContent: "center",
    height: "100%",
    width: 50,
  },
  activeIndicator: {
    position: "absolute",
    bottom: -10,
    width: 15,
    height: 3,
    backgroundColor: "#FFFFFF",
    borderRadius: 2,
  },
});

export default BottomTabNavigator;
