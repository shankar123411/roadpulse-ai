package com.vahanguard.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
public class Challan {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true)
    private String challanNumber;
    private String plateNumber;
    private String ownerName;
    private String ownerPhone;
    private String rtoOffice;
    private String vehicleModel;
    private String violationCode;
    private String violationLabel;
    private String legalSection;
    private int fineAmount;
    private String location;
    private String cameraId;
    private double confidence;
    private String status; // UNPAID, PAID, DISPUTED, DISMISSED
    private String paymentRef;
    private Boolean repeatOffender = false;
    private Integer offenseCount = 1;
    private String vehicleColor;
    private String disputeStatus; // NONE, PENDING, APPROVED, REJECTED
    private String disputeReason;
    private LocalDateTime issuedAt;
    private LocalDateTime paidAt;

    @Lob
    @Column(columnDefinition = "TEXT")
    private String evidenceImageBase64;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getChallanNumber() { return challanNumber; }
    public void setChallanNumber(String challanNumber) { this.challanNumber = challanNumber; }
    public String getPlateNumber() { return plateNumber; }
    public void setPlateNumber(String plateNumber) { this.plateNumber = plateNumber; }
    public String getOwnerName() { return ownerName; }
    public void setOwnerName(String ownerName) { this.ownerName = ownerName; }
    public String getOwnerPhone() { return ownerPhone; }
    public void setOwnerPhone(String ownerPhone) { this.ownerPhone = ownerPhone; }
    public String getRtoOffice() { return rtoOffice; }
    public void setRtoOffice(String rtoOffice) { this.rtoOffice = rtoOffice; }
    public String getVehicleModel() { return vehicleModel; }
    public void setVehicleModel(String vehicleModel) { this.vehicleModel = vehicleModel; }
    public String getViolationCode() { return violationCode; }
    public void setViolationCode(String violationCode) { this.violationCode = violationCode; }
    public String getViolationLabel() { return violationLabel; }
    public void setViolationLabel(String violationLabel) { this.violationLabel = violationLabel; }
    public String getLegalSection() { return legalSection; }
    public void setLegalSection(String legalSection) { this.legalSection = legalSection; }
    public int getFineAmount() { return fineAmount; }
    public void setFineAmount(int fineAmount) { this.fineAmount = fineAmount; }
    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }
    public String getCameraId() { return cameraId; }
    public void setCameraId(String cameraId) { this.cameraId = cameraId; }
    public double getConfidence() { return confidence; }
    public void setConfidence(double confidence) { this.confidence = confidence; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getPaymentRef() { return paymentRef; }
    public void setPaymentRef(String paymentRef) { this.paymentRef = paymentRef; }
    public boolean isRepeatOffender() { return Boolean.TRUE.equals(repeatOffender); }
    public void setRepeatOffender(Boolean repeatOffender) { this.repeatOffender = repeatOffender; }
    public int getOffenseCount() { return offenseCount != null ? offenseCount : 1; }
    public void setOffenseCount(Integer offenseCount) { this.offenseCount = offenseCount; }
    public String getVehicleColor() { return vehicleColor; }
    public void setVehicleColor(String vehicleColor) { this.vehicleColor = vehicleColor; }
    public String getDisputeStatus() { return disputeStatus; }
    public void setDisputeStatus(String disputeStatus) { this.disputeStatus = disputeStatus; }
    public String getDisputeReason() { return disputeReason; }
    public void setDisputeReason(String disputeReason) { this.disputeReason = disputeReason; }
    public LocalDateTime getIssuedAt() { return issuedAt; }
    public void setIssuedAt(LocalDateTime issuedAt) { this.issuedAt = issuedAt; }
    public LocalDateTime getPaidAt() { return paidAt; }
    public void setPaidAt(LocalDateTime paidAt) { this.paidAt = paidAt; }
    public String getEvidenceImageBase64() { return evidenceImageBase64; }
    public void setEvidenceImageBase64(String evidenceImageBase64) { this.evidenceImageBase64 = evidenceImageBase64; }
}
