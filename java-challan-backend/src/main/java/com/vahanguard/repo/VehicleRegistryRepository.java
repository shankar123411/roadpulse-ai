package com.vahanguard.repo;

import com.vahanguard.model.VehicleRegistry;
import org.springframework.data.jpa.repository.JpaRepository;

public interface VehicleRegistryRepository extends JpaRepository<VehicleRegistry, String> {
}
