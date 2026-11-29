import { CheckIcon } from 'phosphor-react-native';
import { useState } from 'react';
import { ScrollView, TextInput, View, type StyleProp, type ViewStyle } from 'react-native';

import { SearchIcon } from '@/components/icons';
import { Press, Text } from '@/components/ui';
import { color } from '@/theme';

import type { College, Department } from './colleges';
import { S } from './DepartmentPicker.styles';

type DepartmentPickerProps = {
  colleges: College[];
  value: Department | undefined; // 지금 고른 학과
  onChange: (department: Department) => void;
  // 검색창 아래 목록 상자 모양 (시트는 꽉 차게, 프로필 만들기는 테두리 있는 상자)
  listStyle?: StyleProp<ViewStyle>;
  searchStyle?: StyleProp<ViewStyle>;
};

// 검색창 + 왼쪽 단과대, 오른쪽 학과 목록. 학과 시트와 프로필 만들기에서 같이 써요
export function DepartmentPicker({
  colleges,
  value,
  onChange,
  listStyle,
  searchStyle,
}: DepartmentPickerProps) {
  // 처음에는 고른 학과의 단과대를 보여줘요
  const [collegeName, setCollegeName] = useState(
    () =>
      colleges.find((college) => college.departments.some((it) => it.code === value?.code))?.name ??
      colleges[0]?.name,
  );
  const [query, setQuery] = useState('');

  const keyword = query.replace(/\s/g, '');
  const searching = keyword.length > 0;

  // 검색 중이면 모든 단과대에서 찾아요
  const visibleDepartments = searching
    ? colleges.flatMap((college) =>
        college.departments.filter((it) => it.name.replace(/\s/g, '').includes(keyword)),
      )
    : (colleges.find((college) => college.name === collegeName)?.departments ?? []);

  return (
    <>
      <View style={[S.search, searchStyle]}>
        <SearchIcon size={18} color={color.textFaint} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="학과 검색 (예: 컴퓨터)"
          placeholderTextColor={color.textDisabled}
          selectionColor={color.brand}
          returnKeyType="search"
          accessibilityLabel="학과 검색"
          style={S.searchInput}
        />
      </View>

      <View style={[S.list, listStyle]}>
        {!searching && (
          <ScrollView style={S.colleges} showsVerticalScrollIndicator={false}>
            {colleges.map((college) => {
              const selected = college.name === collegeName;
              return (
                <Press
                  key={college.name}
                  onPress={() => setCollegeName(college.name)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected }}
                  scaleOnPress={false}
                  style={[S.college, selected && S.collegeSelected]}
                >
                  <Text
                    variant="caption"
                    color={selected ? 'brand' : 'textMuted'}
                    style={selected && S.collegeTextSelected}
                  >
                    {college.name}
                  </Text>
                </Press>
              );
            })}
          </ScrollView>
        )}

        <ScrollView
          style={S.departments}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {visibleDepartments.map((department) => {
            const selected = department.code === value?.code;
            return (
              <Press
                key={department.code}
                onPress={() => onChange(department)}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                scaleOnPress={false}
                style={[S.department, selected && S.departmentSelected]}
              >
                <Text color={selected ? 'brand' : 'textBody'} style={S.departmentName}>
                  {department.name}
                </Text>
                {selected && <CheckIcon size={18} color={color.brand} weight="bold" />}
              </Press>
            );
          })}

          {visibleDepartments.length === 0 && (
            <Text color="textMuted" style={S.noResult}>
              검색 결과가 없어요
            </Text>
          )}
        </ScrollView>
      </View>
    </>
  );
}
