package com.vahanguard.repo;

import com.vahanguard.model.Challan;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ChallanRepository extends JpaRepository<Challan, Long> {
    List<Challan> findAllByOrderByIssuedAtDesc();
    List<Challan> findByPlateNumberIgnoreCaseContainingOrChallanNumberIgnoreCaseContainingOrderByIssuedAtDesc(String plate, String challanNo);
}
