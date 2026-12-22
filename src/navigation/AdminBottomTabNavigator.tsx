import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import {
  Home,
  Settings as SettingsIcon,
  Users,
  BarChart3,
} from "lucide-react-native";
import AdminDashboardScreen from "../screens/AdminDashboardScreen";
import AdminSettings from "../screens/AdminSettings";
import AdminEmployeeManagementScreen from "../screens/AdminEmployeeManagementScreen";
import AdminEmployeeAnalyticsScreen from "../screens/AdminEmployeeAnalyticsScreen";

const Tab = createBottomTabNavigator();

const AdminBottomTabNavigator = () => {
  return (
    <Tab.Navigator
      initialRouteName="Dashboard"
      screenOptions={{
        tabBarActiveTintColor: "#007bff",
        tabBarInactiveTintColor: "#666",
        tabBarStyle: {
          backgroundColor: "#fff",
          borderTopColor: "#ddd",
          borderTopWidth: 1,
          paddingBottom: 5,
          paddingTop: 5,
          height: 60,
        },
        headerShown: false,
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={AdminDashboardScreen}
        options={{
          tabBarLabel: "Dashboard",
          tabBarIcon: ({ color, size }) => <Home color={color} size={size} />,
        }}
      />

      <Tab.Screen
        name="EmployeeManagement"
        component={AdminEmployeeManagementScreen} // Placeholder, replace with actual component
        options={{
          tabBarLabel: "Employee Management",
          tabBarIcon: ({ color, size }) => <Users color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="Analytics"
        component={AdminEmployeeAnalyticsScreen} // Placeholder, replace with actual component
        options={{
          tabBarLabel: "Analytics",
          tabBarIcon: ({ color, size }) => (
            <BarChart3 color={color} size={size} />
          ),
        }}
      />
      <Tab.Screen
        name="Settings"
        component={AdminSettings}
        options={{
          tabBarLabel: "Settings",
          tabBarIcon: ({ color, size }) => (
            <SettingsIcon color={color} size={size} />
          ),
        }}
      />
    </Tab.Navigator>
  );
};

export default AdminBottomTabNavigator;
