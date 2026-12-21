# Password Cracking Visualization

Password Cracking Visualization is an educational  platform that shows how password cracking methods work and  how password length and complexity affect password security

## Experiment Settings

### Test Scenario

There are three  available options

- **6 characters** - a predefined password that contains uppercase letters,lowercase letters and numbers
- **8 characters** - a predefined password with the same character types but a longer length
- **Custom Password** - allows users to enter their own  example password and select the simulation result


### Attack Method

There are two available attack methods

- **Brute-force** - demonstrates how different  combinations of characters are checked one by one
- **Dictionary** - demonstrates how passwords from a predefined  list are checked one by one

Both methods use predefined simulation steps

The results are programmed in  advance to demonstrate different situations,including successful and unsuccessful attempts
### Visualization Speed

Controls how fast the simulation runs

Users can select a speed  from 1 to 20 attempts per second

### Attempt Limit

Allows users to set the maximum  number of failed attempts before the simulation is blocked


## Live Visualization

This section shows the password cracking simulation in real time

Users can see how characters change  during each attempt

It also displays the following information

- Current attempt
- Total attempts
- Failed attempts
- Elapsed time
- Progress percentage

Users can start, pause,resume,stop and reset  the simulation


## Attempt Log

This section shows the  history of all attempts during the current simulation, including the attempt number,password example,result and elapsed time


## Attack Comparison

This section compares the results of Brute-force and Dictionary attacks

Users can see how many attempts each method  required,how much time it took and whether the simulation was successful


## Security Analysis

This section allows users to calculate the number of possible  password combinations based on password length and selected  character types

Available character types

- Lowercase letters (a-z)
- Uppercase letters (A-Z)
- Numbers (0-9)
- Special characters (!,$, %, etc)

The calculator also shows the estimated average  time needed to find a password using brute-force

The estimated time is based on a hypothetical verification time of 1 ms per attempt

Actual performance depends on the hashing algorithm,its configuration  and hardware


## Stack

- HTML
- CSS
- JavaScript

