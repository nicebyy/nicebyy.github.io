---
title: "[BOJ 1744] 수 묶기 - Java / Kotlin (그리디 정렬 & 양수/음수/0/1 분류)"
date: "2021-10-26"
category: "PS/BOJ"
tags: ["BOJ","그리디","정렬","수학","Java","Kotlin"]
summary: "양수는 큰 수끼리 곱하고, 1은 더하는 것이 이득이며, 음수는 절댓값이 큰 수끼리 곱하거나 0으로 상쇄시키는 수 묶기 최적화 풀이"
---

## 1. 문제 개요 및 조건 분석

| 항목 | 내용 |
| :--- | :--- |
| **문제 이름** | 수 묶기 (백준 1744번 / 골드 4) |
| **플랫폼 / 난이도** | 백준 (골드 4, 1744번) |
| **문제 링크** | [백준 1744번](https://www.acmicpc.net/problem/1744) |
| **제한 사항** | 시간 제한 2초, 메모리 제한 128MB |
| **입력 조건** | 수열의 크기 $N \le 50$, 각 수는 $-1,000 \le X \le 1,000$ |
| **핵심 규칙** | 수열의 두 수를 묶어 곱하거나 묶지 않고 더할 때, **수열의 합을 최대화** |

---

## 2. 접근 아이디어: 4가지 그룹 분할과 최적 묶기 전략

### 수의 특성에 따른 최적 연산
1. **1보다 큰 양수**:
   - 큰 수끼리 2개씩 묶어 곱하는 것이 무조건 더하는 것보다 큽니다 ($3 \times 4 = 12 > 3 + 4$).
2. **숫자 1**:
   - 1은 어떤 수와 곱하면 자기 자신이 되므로 곱하는 것보다 **더하는 것($1 + X > 1 \times X$)이 무조건 이득**입니다.
3. **음수**:
   - 절댓값이 큰 음수끼리 2개씩 곱하면 큰 양수가 됩니다 ($-5 \times -4 = 20$).
4. **숫자 0**:
   - 음수가 홀수 개 남아 1개가 남았을 때, 0이 있다면 **$0 \times (\text{음수}) = 0$으로 상쇄**시키는 것이 최적입니다.

---

## 3. 풀이 코드 (Java / Kotlin)

### Java (Stream API)

```java
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

public class Main {
    public static void main(String[] args) throws IOException {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        int n = Integer.parseInt(br.readLine());

        int[] nums = new int[n];
        for (int i = 0; i < n; i++) {
            nums[i] = Integer.parseInt(br.readLine());
        }

        // 양수는 내림차순, 음수는 오름차순(절댓값 큰 순서) 정렬
        List<Integer> positives = Arrays.stream(nums)
                .filter(v -> v > 1)
                .boxed()
                .sorted(Comparator.reverseOrder())
                .collect(Collectors.toList());

        List<Integer> negatives = Arrays.stream(nums)
                .filter(v -> v < 0)
                .boxed()
                .sorted()
                .collect(Collectors.toList());

        int oneCount = (int) Arrays.stream(nums)
                .filter(v -> v == 1)
                .count();

        boolean hasZero = Arrays.stream(nums)
                .anyMatch(v -> v == 0);

        int positiveSum = IntStream.iterate(0, i -> i < positives.size(), i -> i + 2)
                .map(i -> i + 1 < positives.size()
                        ? positives.get(i) * positives.get(i + 1)
                        : positives.get(i))
                .sum();

        int negativeSum = IntStream.iterate(0, i -> i < negatives.size(), i -> i + 2)
                .map(i -> i + 1 < negatives.size()
                        ? negatives.get(i) * negatives.get(i + 1)
                        : (hasZero ? 0 : negatives.get(i)))
                .sum();

        System.out.println(oneCount + positiveSum + negativeSum);
    }
}
```

### Kotlin

```kotlin
fun main() {
    val br = System.`in`.bufferedReader()
    val n = br.readLine().trim().toInt()
    val nums = IntArray(n) { br.readLine().trim().toInt() }

    val positives = nums.filter { it > 1 }.sortedDescending()
    val negatives = nums.filter { it < 0 }.sorted()
    val oneCount = nums.count { it == 1 }
    val hasZero = nums.any { it == 0 }

    val positiveSum = positives.chunked(2) { pair ->
        if (pair.size == 2) pair[0] * pair[1] else pair[0]
    }.sum()

    val negativeSum = negatives.chunked(2) { pair ->
        if (pair.size == 2) pair[0] * pair[1] else if (hasZero) 0 else pair[0]
    }.sum()

    println(oneCount + positiveSum + negativeSum)
}
```

---

## 4. 복잡도 분석

- **시간 복잡도**: $O(N \log N)$ — 정렬 시간. $N \le 50$으로 수 밀리초 내 즉시 완료.
- **공간 복잡도**: $O(N)$ — 그룹별 리스트.

---

## 5. 채점 결과 및 통과 인증

![채점 결과](/images/posts/boj-1744-tie-numbers/result.png)
