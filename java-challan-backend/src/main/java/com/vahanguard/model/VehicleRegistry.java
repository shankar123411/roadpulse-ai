package com.vahanguard.model;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;

@Entity
public class VehicleRegistry {
    @Id
    private String plateNumber;
    private String ownerName;
    private String phone;
    private String rtoOffice;
    private String vehicleType;
    private String vehicleModel;

    public VehicleRegistry() {}

    public VehicleRegistry(String plateNumber, String ownerName, String phone, String rtoOffice, String vehicleType, String vehicleModel) {
        this.plateNumber = plateNumber;
        this.ownerName = ownerName;
        this.phone = phone;
        this.rtoOffice = rtoOffice;
        this.vehicleType = vehicleType;
        this.vehicleModel = vehicleModel;
    }

    public String getPlateNumber() { return plateNumber; }
    public void setPlateNumber(String plateNumber) { this.plateNumber = plateNumber; }
    public String getOwnerName() { return ownerName; }
    public void setOwnerName(String ownerName) { this.ownerName = ownerName; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public String getRtoOffice() { return rtoOffice; }
    public void setRtoOffice(String rtoOffice) { this.rtoOffice = rtoOffice; }
    public String getVehicleType() { return vehicleType; }
    public void setVehicleType(String vehicleType) { this.vehicleType = vehicleType; }
    public String getVehicleModel() { return vehicleModel; }
    public void setVehicleModel(String vehicleModel) { this.vehicleModel = vehicleModel; }
}
